package com.devpulse.github;

import com.devpulse.common.BadRequestException;
import com.devpulse.common.ResourceNotFoundException;
import com.devpulse.github.dto.GitHubBranchDto;
import com.devpulse.github.dto.GitHubCommitDto;
import com.devpulse.github.dto.GitHubCommitsResponse;
import com.devpulse.github.dto.GitHubContentsResponse;
import com.devpulse.github.dto.GitHubFileResponse;
import com.devpulse.github.dto.GitHubPullRequestDto;
import com.devpulse.github.dto.GitHubPullRequestsResponse;
import com.devpulse.github.dto.GitHubReadmeDto;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

@Component
public class DefaultGitHubApiClient implements GitHubApiClient {

    private static final Logger log = LoggerFactory.getLogger(DefaultGitHubApiClient.class);
    private static final String GITHUB_OAUTH_TOKEN_URL = "https://github.com/login/oauth/access_token";
    private static final String GITHUB_API_BASE = "https://api.github.com";
    private static final String API_VERSION = "2022-11-28";
    private static final int MAX_REPO_PAGES = 10;
    private static final int REPO_PAGE_SIZE = 100;
    private static final long MAX_INLINE_FILE_BYTES = 1024 * 1024; // 1MB

    private final GitHubOAuthProperties properties;
    private final ObjectMapper objectMapper;
    private final RestClient restClient;

    public DefaultGitHubApiClient(GitHubOAuthProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.restClient = RestClient.builder().build();
    }

    @Override
    public OAuthTokenResult exchangeCodeForToken(String code, String redirectUri) {
        if (!properties.isConfigured()) {
            throw new BadRequestException("GitHub OAuth is not configured on the backend. Please set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET.");
        }

        try {
            MultiValueMap<String, String> body = new LinkedMultiValueMap<>();
            body.add("client_id", properties.getClientId());
            body.add("client_secret", properties.getClientSecret());
            body.add("code", code);
            body.add("redirect_uri", redirectUri);

            String responseBody = restClient.post()
                    .uri(GITHUB_OAUTH_TOKEN_URL)
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(String.class);

            JsonNode root = objectMapper.readTree(responseBody);
            if (root.has("error")) {
                String errorDesc = root.path("error_description").asText(root.path("error").asText("GitHub authorization failed"));
                throw new BadRequestException("GitHub OAuth error: " + errorDesc);
            }

            String accessToken = root.path("access_token").asText("");
            if (accessToken.isBlank()) {
                throw new BadRequestException("GitHub OAuth exchange failed: access_token missing from response.");
            }

            String scope = root.path("scope").asText("");
            String tokenType = root.path("token_type").asText("bearer");
            return new OAuthTokenResult(accessToken, scope, tokenType);
        } catch (BadRequestException e) {
            throw e;
        } catch (RestClientResponseException e) {
            log.warn("GitHub OAuth token exchange failed with HTTP status {}", e.getStatusCode().value());
            throw new BadRequestException("Failed to exchange authorization code with GitHub.");
        } catch (Exception e) {
            log.warn("GitHub OAuth token exchange failed: {}", e.getMessage());
            throw new BadRequestException("Failed to communicate with GitHub OAuth service.");
        }
    }

    @Override
    public void revokeToken(String accessToken) {
        if (!properties.isConfigured() || accessToken == null || accessToken.isBlank()) {
            return;
        }
        try {
            String basicAuth = Base64.getEncoder().encodeToString(
                    (properties.getClientId() + ":" + properties.getClientSecret()).getBytes(StandardCharsets.UTF_8)
            );
            String revokeUrl = GITHUB_API_BASE + "/applications/" + properties.getClientId() + "/token";
            String payload = objectMapper.writeValueAsString(Map.of("access_token", accessToken));

            restClient.method(HttpMethod.DELETE)
                    .uri(revokeUrl)
                    .header(HttpHeaders.AUTHORIZATION, "Basic " + basicAuth)
                    .header(HttpHeaders.ACCEPT, "application/vnd.github+json")
                    .header("X-GitHub-Api-Version", API_VERSION)
                    .header(HttpHeaders.USER_AGENT, "DevPulse-App")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception e) {
            // Best-effort revocation; never block disconnect or log sensitive token
            log.debug("GitHub token revocation returned non-success status: {}", e.getMessage());
        }
    }

    @Override
    public GitHubUserProfile fetchAuthenticatedUser(String accessToken) {
        JsonNode root = executeGet(accessToken, GITHUB_API_BASE + "/user", "GitHub user profile");
        return new GitHubUserProfile(
                root.path("id").asLong(),
                root.path("login").asText(""),
                textOrNull(root, "name"),
                textOrNull(root, "avatar_url"),
                textOrNull(root, "html_url"),
                root.path("public_repos").asInt(0),
                root.path("owned_private_repos").asInt(0)
        );
    }

    @Override
    public List<GitHubApiRepo> fetchUserRepositories(String accessToken) {
        List<GitHubApiRepo> allRepos = new ArrayList<>();

        for (int page = 1; page <= MAX_REPO_PAGES; page++) {
            String uri = UriComponentsBuilder.fromHttpUrl(GITHUB_API_BASE + "/user/repos")
                    .queryParam("affiliation", "owner,collaborator,organization_member")
                    .queryParam("sort", "updated")
                    .queryParam("direction", "desc")
                    .queryParam("per_page", REPO_PAGE_SIZE)
                    .queryParam("page", page)
                    .build()
                    .toUriString();

            ResponseEntity<String> response = executeGetEntity(accessToken, uri, "GitHub repositories");
            try {
                JsonNode arrayNode = objectMapper.readTree(response.getBody());
                if (!arrayNode.isArray() || arrayNode.isEmpty()) {
                    break;
                }

                for (JsonNode repoNode : arrayNode) {
                    allRepos.add(mapRepo(repoNode));
                }

                String linkHeader = response.getHeaders().getFirst("Link");
                boolean hasNextLink = linkHeader != null && linkHeader.contains("rel=\"next\"");
                if (!hasNextLink && arrayNode.size() < REPO_PAGE_SIZE) {
                    break;
                }
            } catch (Exception e) {
                throw new BadRequestException("Failed to parse repositories returned from GitHub.");
            }
        }

        return allRepos;
    }

    @Override
    public GitHubApiRepo fetchRepositoryById(String accessToken, long repositoryId) {
        String uri = GITHUB_API_BASE + "/repositories/" + repositoryId;
        JsonNode repoNode = executeGet(accessToken, uri, "GitHub repository");
        return mapRepo(repoNode);
    }

    @Override
    public List<GitHubBranchDto> fetchBranches(String accessToken, long repositoryId, String defaultBranch) {
        List<GitHubBranchDto> branches = new ArrayList<>();
        for (int page = 1; page <= 5; page++) {
            String uri = UriComponentsBuilder.fromHttpUrl(GITHUB_API_BASE + "/repositories/" + repositoryId + "/branches")
                    .queryParam("per_page", 100)
                    .queryParam("page", page)
                    .build()
                    .toUriString();

            JsonNode arrayNode = executeGet(accessToken, uri, "Repository branches");
            if (!arrayNode.isArray() || arrayNode.isEmpty()) {
                break;
            }
            for (JsonNode node : arrayNode) {
                String name = node.path("name").asText("");
                boolean isProtected = node.path("protected").asBoolean(false);
                boolean isDefault = defaultBranch != null && defaultBranch.equals(name);
                branches.add(new GitHubBranchDto(name, isDefault, isProtected));
            }
            if (arrayNode.size() < 100) {
                break;
            }
        }

        branches.sort(Comparator.comparing(GitHubBranchDto::isDefault).reversed()
                .thenComparing(GitHubBranchDto::name, String.CASE_INSENSITIVE_ORDER));
        return branches;
    }

    @Override
    public GitHubContentsResponse fetchContents(String accessToken, long repositoryId, String path, String branch) {
        String cleanPath = sanitizeRelativePath(path);
        String encodedPath = encodePathSegments(cleanPath);
        String baseUrl = GITHUB_API_BASE + "/repositories/" + repositoryId + "/contents"
                + (encodedPath.isEmpty() ? "" : "/" + encodedPath);

        UriComponentsBuilder builder = UriComponentsBuilder.fromHttpUrl(baseUrl);
        if (branch != null && !branch.isBlank()) {
            builder.queryParam("ref", branch.trim());
        }
        String uri = builder.build(true).toUriString();

        try {
            JsonNode root = executeGet(accessToken, uri, "Repository contents");
            List<com.devpulse.github.dto.GitHubTreeItemDto> items = new ArrayList<>();

            if (root.isArray()) {
                for (JsonNode item : root) {
                    items.add(new com.devpulse.github.dto.GitHubTreeItemDto(
                            item.path("name").asText(""),
                            item.path("path").asText(""),
                            item.path("type").asText("file"),
                            item.path("size").asLong(0),
                            item.path("sha").asText(""),
                            textOrNull(item, "html_url"),
                            textOrNull(item, "download_url")
                    ));
                }
            } else if (root.isObject()) {
                // Single file returned if someone targeted a file path
                items.add(new com.devpulse.github.dto.GitHubTreeItemDto(
                        root.path("name").asText(""),
                        root.path("path").asText(""),
                        root.path("type").asText("file"),
                        root.path("size").asLong(0),
                        root.path("sha").asText(""),
                        textOrNull(root, "html_url"),
                        textOrNull(root, "download_url")
                ));
            }

            items.sort(Comparator
                    .comparing((com.devpulse.github.dto.GitHubTreeItemDto item) -> !"dir".equalsIgnoreCase(item.type()))
                    .thenComparing(com.devpulse.github.dto.GitHubTreeItemDto::name, String.CASE_INSENSITIVE_ORDER));

            return new GitHubContentsResponse(cleanPath, branch, false, items);
        } catch (ResourceNotFoundException ex) {
            if (cleanPath.isEmpty() && ex.getMessage() != null && ex.getMessage().toLowerCase().contains("empty")) {
                return new GitHubContentsResponse("", branch, true, List.of());
            }
            throw ex;
        }
    }

    @Override
    public GitHubFileResponse fetchFile(String accessToken, long repositoryId, String path, String branch) {
        String cleanPath = sanitizeRelativePath(path);
        if (cleanPath.isEmpty()) {
            throw new BadRequestException("File path is required.");
        }

        String encodedPath = encodePathSegments(cleanPath);
        UriComponentsBuilder builder = UriComponentsBuilder.fromHttpUrl(
                GITHUB_API_BASE + "/repositories/" + repositoryId + "/contents/" + encodedPath);
        if (branch != null && !branch.isBlank()) {
            builder.queryParam("ref", branch.trim());
        }
        String uri = builder.build(true).toUriString();

        JsonNode root = executeGet(accessToken, uri, "Repository file");
        if (root.isArray()) {
            throw new BadRequestException("The requested path refers to a directory, not a file.");
        }

        String name = root.path("name").asText("");
        String filePath = root.path("path").asText(cleanPath);
        long size = root.path("size").asLong(0);
        String sha = root.path("sha").asText("");
        String encoding = root.path("encoding").asText("");
        String rawContent = root.path("content").asText("");
        String htmlUrl = textOrNull(root, "html_url");
        String downloadUrl = textOrNull(root, "download_url");

        boolean truncated = size > MAX_INLINE_FILE_BYTES || (rawContent.isBlank() && size > 0 && !"base64".equalsIgnoreCase(encoding));
        boolean binary = false;
        String decodedContent = "";

        if (!truncated && "base64".equalsIgnoreCase(encoding) && !rawContent.isBlank()) {
            try {
                byte[] bytes = Base64.getMimeDecoder().decode(rawContent);
                if (looksBinary(bytes)) {
                    binary = true;
                } else {
                    decodedContent = new String(bytes, StandardCharsets.UTF_8);
                }
            } catch (Exception e) {
                binary = true;
            }
        } else if (!truncated && !rawContent.isBlank()) {
            decodedContent = rawContent;
        }

        return new GitHubFileResponse(
                name,
                filePath,
                branch,
                size,
                sha,
                encoding,
                decodedContent,
                binary,
                truncated,
                htmlUrl,
                downloadUrl
        );
    }

    @Override
    public GitHubReadmeDto fetchReadme(String accessToken, long repositoryId, String branch) {
        UriComponentsBuilder builder = UriComponentsBuilder.fromHttpUrl(
                GITHUB_API_BASE + "/repositories/" + repositoryId + "/readme");
        if (branch != null && !branch.isBlank()) {
            builder.queryParam("ref", branch.trim());
        }
        String uri = builder.build(true).toUriString();

        try {
            JsonNode root = executeGet(accessToken, uri, "Repository README");
            String encoding = root.path("encoding").asText("");
            String rawContent = root.path("content").asText("");
            String decoded = "";
            if ("base64".equalsIgnoreCase(encoding) && !rawContent.isBlank()) {
                byte[] bytes = Base64.getMimeDecoder().decode(rawContent);
                if (!looksBinary(bytes)) {
                    decoded = new String(bytes, StandardCharsets.UTF_8);
                }
            } else {
                decoded = rawContent;
            }
            return new GitHubReadmeDto(
                    root.path("name").asText("README.md"),
                    root.path("path").asText("README.md"),
                    decoded,
                    textOrNull(root, "html_url")
            );
        } catch (ResourceNotFoundException e) {
            return null;
        }
    }

    @Override
    public GitHubCommitsResponse fetchCommits(String accessToken, long repositoryId, String branch, int page, int perPage) {
        int safePage = Math.max(1, page);
        int safePerPage = Math.min(Math.max(1, perPage), 50);

        UriComponentsBuilder builder = UriComponentsBuilder.fromHttpUrl(
                        GITHUB_API_BASE + "/repositories/" + repositoryId + "/commits")
                .queryParam("per_page", safePerPage)
                .queryParam("page", safePage);
        if (branch != null && !branch.isBlank()) {
            builder.queryParam("sha", branch.trim());
        }
        String uri = builder.build().toUriString();

        try {
            ResponseEntity<String> response = restClient.get()
                    .uri(uri)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                    .header(HttpHeaders.ACCEPT, "application/vnd.github+json")
                    .header("X-GitHub-Api-Version", API_VERSION)
                    .header(HttpHeaders.USER_AGENT, "DevPulse-App")
                    .retrieve()
                    .toEntity(String.class);

            JsonNode arrayNode = objectMapper.readTree(response.getBody());
            List<GitHubCommitDto> commits = new ArrayList<>();
            if (arrayNode.isArray()) {
                for (JsonNode node : arrayNode) {
                    String sha = node.path("sha").asText("");
                    String shortSha = sha.length() >= 7 ? sha.substring(0, 7) : sha;
                    JsonNode commitNode = node.path("commit");
                    String fullMessage = commitNode.path("message").asText("");
                    int newlineIdx = fullMessage.indexOf('\n');
                    String title = newlineIdx > 0 ? fullMessage.substring(0, newlineIdx).trim() : fullMessage.trim();

                    JsonNode commitAuthorNode = commitNode.path("author");
                    JsonNode ghAuthorNode = node.path("author");
                    String authorName = textOrNull(commitAuthorNode, "name");
                    String authorLogin = ghAuthorNode.isObject() ? textOrNull(ghAuthorNode, "login") : null;
                    String authorAvatarUrl = ghAuthorNode.isObject() ? textOrNull(ghAuthorNode, "avatar_url") : null;
                    String committedAt = textOrNull(commitAuthorNode, "date");
                    String htmlUrl = textOrNull(node, "html_url");

                    commits.add(new GitHubCommitDto(
                            sha,
                            shortSha,
                            title,
                            fullMessage,
                            authorName != null ? authorName : (authorLogin != null ? authorLogin : "Unknown"),
                            authorLogin,
                            authorAvatarUrl,
                            committedAt,
                            htmlUrl
                    ));
                }
            }

            String linkHeader = response.getHeaders().getFirst("Link");
            boolean hasMore = (linkHeader != null && linkHeader.contains("rel=\"next\"")) || commits.size() >= safePerPage;
            return new GitHubCommitsResponse(branch, false, safePage, safePerPage, hasMore, commits);
        } catch (HttpClientErrorException ex) {
            if (ex.getStatusCode().value() == 409) {
                // GitHub returns 409 Conflict when the repository has no commits yet
                return new GitHubCommitsResponse(branch, true, safePage, safePerPage, false, List.of());
            }
            handleClientError(ex, "Repository commits");
            throw ex;
        } catch (RestClientResponseException ex) {
            log.warn("GitHub API error for Repository commits: status={}", ex.getStatusCode().value());
            throw new BadRequestException("GitHub API returned an error while fetching Repository commits.");
        } catch (Exception e) {
            throw new BadRequestException("Failed to parse Repository commits response from GitHub.");
        }
    }

    @Override
    public GitHubPullRequestsResponse fetchPullRequests(String accessToken, long repositoryId, String state, int page, int perPage) {
        int safePage = Math.max(1, page);
        int safePerPage = Math.min(Math.max(1, perPage), 50);
        String normalizedState = (state != null && (state.equalsIgnoreCase("open") || state.equalsIgnoreCase("closed")))
                ? state.toLowerCase()
                : "all";

        String uri = UriComponentsBuilder.fromHttpUrl(
                        GITHUB_API_BASE + "/repositories/" + repositoryId + "/pulls")
                .queryParam("state", normalizedState)
                .queryParam("sort", "updated")
                .queryParam("direction", "desc")
                .queryParam("per_page", safePerPage)
                .queryParam("page", safePage)
                .build()
                .toUriString();

        ResponseEntity<String> response = executeGetEntity(accessToken, uri, "Repository pull requests");
        try {
            JsonNode arrayNode = objectMapper.readTree(response.getBody());
            List<GitHubPullRequestDto> pullRequests = new ArrayList<>();

            if (arrayNode.isArray()) {
                for (JsonNode node : arrayNode) {
                    String mergedAt = textOrNull(node, "merged_at");
                    boolean merged = mergedAt != null;
                    JsonNode userNode = node.path("user");
                    JsonNode headNode = node.path("head");
                    JsonNode baseNode = node.path("base");

                    List<String> labels = new ArrayList<>();
                    JsonNode labelsNode = node.path("labels");
                    if (labelsNode.isArray()) {
                        for (JsonNode label : labelsNode) {
                            String labelName = textOrNull(label, "name");
                            if (labelName != null) {
                                labels.add(labelName);
                            }
                        }
                    }

                    pullRequests.add(new GitHubPullRequestDto(
                            node.path("id").asLong(),
                            node.path("number").asInt(),
                            node.path("title").asText(""),
                            node.path("state").asText("open"),
                            merged,
                            node.path("draft").asBoolean(false),
                            userNode.isObject() ? textOrNull(userNode, "login") : null,
                            userNode.isObject() ? textOrNull(userNode, "avatar_url") : null,
                            headNode.isObject() ? textOrNull(headNode, "ref") : null,
                            baseNode.isObject() ? textOrNull(baseNode, "ref") : null,
                            textOrNull(node, "created_at"),
                            textOrNull(node, "updated_at"),
                            mergedAt,
                            textOrNull(node, "html_url"),
                            labels
                    ));
                }
            }

            String linkHeader = response.getHeaders().getFirst("Link");
            boolean hasMore = (linkHeader != null && linkHeader.contains("rel=\"next\"")) || pullRequests.size() >= safePerPage;
            return new GitHubPullRequestsResponse(normalizedState, safePage, safePerPage, hasMore, pullRequests);
        } catch (Exception e) {
            throw new BadRequestException("Failed to parse Repository pull requests response from GitHub.");
        }
    }

    private JsonNode executeGet(String accessToken, String uri, String resourceName) {
        ResponseEntity<String> response = executeGetEntity(accessToken, uri, resourceName);
        try {
            return objectMapper.readTree(response.getBody());
        } catch (Exception e) {
            throw new BadRequestException("Failed to parse " + resourceName + " response from GitHub.");
        }
    }

    private ResponseEntity<String> executeGetEntity(String accessToken, String uri, String resourceName) {
        try {
            return restClient.get()
                    .uri(uri)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                    .header(HttpHeaders.ACCEPT, "application/vnd.github+json")
                    .header("X-GitHub-Api-Version", API_VERSION)
                    .header(HttpHeaders.USER_AGENT, "DevPulse-App")
                    .retrieve()
                    .toEntity(String.class);
        } catch (HttpClientErrorException ex) {
            handleClientError(ex, resourceName);
            throw ex;
        } catch (RestClientResponseException ex) {
            log.warn("GitHub API error for {}: status={}", resourceName, ex.getStatusCode().value());
            throw new BadRequestException("GitHub API returned an error while fetching " + resourceName + ".");
        }
    }

    private void handleClientError(HttpClientErrorException ex, String resourceName) {
        int status = ex.getStatusCode().value();
        HttpHeaders headers = ex.getResponseHeaders();

        if (status == 401) {
            throw new GitHubTokenRevokedException("GitHub authorization expired or was revoked. Please reconnect your GitHub account.");
        }

        if (status == 429 || (status == 403 && headers != null && "0".equals(headers.getFirst("X-RateLimit-Remaining")))) {
            String resetMsg = "";
            if (headers != null && headers.getFirst("X-RateLimit-Reset") != null) {
                try {
                    long epoch = Long.parseLong(headers.getFirst("X-RateLimit-Reset"));
                    String formatted = DateTimeFormatter.ISO_INSTANT.format(Instant.ofEpochSecond(epoch).atOffset(ZoneOffset.UTC));
                    resetMsg = " Limit resets at " + formatted + ".";
                } catch (NumberFormatException ignored) {
                }
            }
            throw new GitHubRateLimitException("GitHub API rate limit exceeded. Please wait before refreshing." + resetMsg);
        }

        if (status == 403) {
            throw new BadRequestException("Permission denied by GitHub while accessing " + resourceName + ". You may need to reconnect with private repository permissions.");
        }

        if (status == 404) {
            String body = ex.getResponseBodyAsString();
            if (body != null && body.toLowerCase().contains("this repository is empty")) {
                throw new ResourceNotFoundException("This repository is empty.");
            }
            throw new ResourceNotFoundException(resourceName + " was not found on GitHub or is no longer accessible.");
        }

        throw new BadRequestException("GitHub API rejected the request for " + resourceName + " (HTTP " + status + ").");
    }

    private GitHubApiRepo mapRepo(JsonNode node) {
        JsonNode ownerNode = node.path("owner");
        boolean isPrivate = node.path("private").asBoolean(false);
        String visibility = textOrNull(node, "visibility");
        if (visibility == null || visibility.isBlank()) {
            visibility = isPrivate ? "private" : "public";
        }
        return new GitHubApiRepo(
                node.path("id").asLong(),
                textOrNull(node, "node_id"),
                node.path("name").asText(""),
                node.path("full_name").asText(""),
                ownerNode.path("login").asText(""),
                textOrNull(ownerNode, "avatar_url"),
                textOrNull(node, "description"),
                isPrivate,
                visibility,
                textOrNull(node, "language"),
                node.path("stargazers_count").asInt(0),
                node.path("forks_count").asInt(0),
                node.path("default_branch").asText("main"),
                textOrNull(node, "html_url"),
                textOrNull(node, "created_at"),
                textOrNull(node, "updated_at")
        );
    }

    private static String textOrNull(JsonNode node, String field) {
        if (node == null || !node.has(field) || node.get(field).isNull()) {
            return null;
        }
        String value = node.get(field).asText();
        return value != null && !value.isBlank() ? value : null;
    }

    private static String sanitizeRelativePath(String path) {
        if (path == null) return "";
        String cleaned = path.trim().replaceAll("^/+", "").replaceAll("/+$", "");
        if (cleaned.contains("..")) {
            throw new BadRequestException("Invalid repository path.");
        }
        return cleaned;
    }

    private static String encodePathSegments(String path) {
        if (path == null || path.isEmpty()) {
            return "";
        }
        String[] segments = path.split("/");
        List<String> encoded = new ArrayList<>(segments.length);
        for (String seg : segments) {
            if (!seg.isEmpty()) {
                encoded.add(URLEncoder.encode(seg, StandardCharsets.UTF_8).replace("+", "%20"));
            }
        }
        return String.join("/", encoded);
    }

    private static boolean looksBinary(byte[] bytes) {
        int checkLen = Math.min(bytes.length, 4096);
        for (int i = 0; i < checkLen; i++) {
            if (bytes[i] == 0) {
                return true;
            }
        }
        return false;
    }
}
