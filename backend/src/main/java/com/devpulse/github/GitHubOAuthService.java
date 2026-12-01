package com.devpulse.github;

import com.devpulse.auth.oauth.OAuthSession;
import com.devpulse.auth.oauth.OAuthSessionRepository;
import com.devpulse.common.BadRequestException;
import com.devpulse.common.ResourceNotFoundException;
import com.devpulse.common.UnauthorizedException;
import com.devpulse.github.GitHubApiClient.GitHubApiRepo;
import com.devpulse.github.GitHubApiClient.GitHubUserProfile;
import com.devpulse.github.GitHubApiClient.OAuthTokenResult;
import com.devpulse.github.dto.GitHubConnectResponse;
import com.devpulse.github.dto.GitHubConnectionResponse;
import com.devpulse.user.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Service
public class GitHubOAuthService {

    private static final Logger log = LoggerFactory.getLogger(GitHubOAuthService.class);
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final String GITHUB_AUTHORIZE_URL = "https://github.com/login/oauth/authorize";
    private static final Set<String> ALLOWED_RETURN_PATHS = Set.of(
            "/github",
            "/settings",
            "/onboarding",
            "/projects",
            "/dashboard"
    );

    private final GitHubOAuthProperties properties;
    private final GitHubApiClient gitHubApiClient;
    private final GitHubConnectionRepository connectionRepository;
    private final OAuthSessionRepository sessionRepository;
    private final UserRepository userRepository;
    private final TokenEncryptionService encryptionService;
    private final GitHubRepositoryService repositoryService;

    public GitHubOAuthService(GitHubOAuthProperties properties,
                              GitHubApiClient gitHubApiClient,
                              GitHubConnectionRepository connectionRepository,
                              OAuthSessionRepository sessionRepository,
                              UserRepository userRepository,
                              TokenEncryptionService encryptionService,
                              GitHubRepositoryService repositoryService) {
        this.properties = properties;
        this.gitHubApiClient = gitHubApiClient;
        this.connectionRepository = connectionRepository;
        this.sessionRepository = sessionRepository;
        this.userRepository = userRepository;
        this.encryptionService = encryptionService;
        this.repositoryService = repositoryService;
    }

    @Transactional
    public GitHubConnectResponse startConnect(UUID userId, String returnTo, boolean includePrivate) {
        if (userId == null) {
            throw new UnauthorizedException("User must be authenticated to connect a GitHub account.");
        }
        if (!userRepository.existsById(userId)) {
            throw new ResourceNotFoundException("User not found with id: " + userId);
        }

        String safeReturnTo = sanitizeReturnTo(returnTo);

        byte[] randomBytes = new byte[24];
        SECURE_RANDOM.nextBytes(randomBytes);
        String stateToken = Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);

        OAuthSession session = new OAuthSession(
                stateToken,
                "WEB",
                "GITHUB_LINK",
                null,
                null,
                userId,
                Instant.now().plus(10, ChronoUnit.MINUTES)
        );
        session.setProvider("github");
        session.setReturnTo(safeReturnTo);

        OAuthSession savedSession = sessionRepository.save(session);
        String compositeState = savedSession.getId() + ":" + stateToken;

        String scope = includePrivate ? "read:user repo" : "read:user public_repo";

        String authorizationUrl;
        if (!properties.isConfigured()) {
            authorizationUrl = UriComponentsBuilder.fromHttpUrl(properties.getRedirectUri())
                    .queryParam("error", "not_configured")
                    .queryParam("error_description", "GitHub OAuth credentials (GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET) are not configured on the backend.")
                    .queryParam("state", compositeState)
                    .build()
                    .toUriString();
        } else {
            authorizationUrl = UriComponentsBuilder.fromHttpUrl(GITHUB_AUTHORIZE_URL)
                    .queryParam("client_id", properties.getClientId())
                    .queryParam("redirect_uri", properties.getRedirectUri())
                    .queryParam("scope", scope)
                    .queryParam("state", compositeState)
                    .queryParam("allow_signup", "true")
                    .build()
                    .toUriString();
        }

        return new GitHubConnectResponse(authorizationUrl, stateToken, savedSession.getId().toString());
    }

    @Transactional
    public String handleCallback(String code, String stateParam, String error, String errorDescription) {
        if (stateParam == null || !stateParam.contains(":")) {
            return buildErrorRedirect("/github", "INVALID_STATE", "Invalid or missing GitHub OAuth state parameter.");
        }

        String[] parts = stateParam.split(":", 2);
        UUID sessionId;
        try {
            sessionId = UUID.fromString(parts[0]);
        } catch (IllegalArgumentException e) {
            return buildErrorRedirect("/github", "INVALID_STATE", "Malformed GitHub OAuth session identifier.");
        }
        String stateToken = parts[1];

        Optional<OAuthSession> sessionOpt = sessionRepository.findById(sessionId);
        if (sessionOpt.isEmpty()) {
            return buildErrorRedirect("/github", "SESSION_NOT_FOUND", "GitHub OAuth session not found or expired.");
        }

        OAuthSession session = sessionOpt.get();
        String safeReturnTo = sanitizeReturnTo(session.getReturnTo());

        if (!"github".equalsIgnoreCase(session.getProvider()) || !"GITHUB_LINK".equalsIgnoreCase(session.getAction())) {
            return buildErrorRedirect(safeReturnTo, "INVALID_SESSION", "OAuth session does not match GitHub linking.");
        }

        if (session.isExpired()) {
            session.setStatus("EXPIRED");
            sessionRepository.save(session);
            return buildErrorRedirect(safeReturnTo, "SESSION_EXPIRED", "GitHub authorization session timed out. Please try again.");
        }

        if (!"PENDING".equals(session.getStatus())) {
            return buildErrorRedirect(safeReturnTo, "SESSION_ALREADY_USED", "This GitHub authorization request has already been processed.");
        }

        if (!session.getState().equals(stateToken)) {
            return buildErrorRedirect(safeReturnTo, "STATE_MISMATCH", "GitHub OAuth state verification failed.");
        }

        if (error != null && !error.isBlank()) {
            session.setStatus("FAILED");
            sessionRepository.save(session);
            String message = (errorDescription != null && !errorDescription.isBlank())
                    ? errorDescription
                    : "GitHub authorization was denied or cancelled.";
            return buildErrorRedirect(safeReturnTo, "GITHUB_AUTH_DENIED", message);
        }

        if (code == null || code.isBlank()) {
            session.setStatus("FAILED");
            sessionRepository.save(session);
            return buildErrorRedirect(safeReturnTo, "MISSING_CODE", "Missing authorization code from GitHub.");
        }

        UUID userId = session.getUserId();
        if (userId == null || !userRepository.existsById(userId)) {
            session.setStatus("FAILED");
            sessionRepository.save(session);
            return buildErrorRedirect(safeReturnTo, "UNAUTHORIZED", "Authenticated DevPulse user could not be verified.");
        }

        try {
            OAuthTokenResult tokenResult = gitHubApiClient.exchangeCodeForToken(code, properties.getRedirectUri());
            GitHubUserProfile ghUser = gitHubApiClient.fetchAuthenticatedUser(tokenResult.accessToken());

            if (ghUser.id() <= 0 || ghUser.login() == null || ghUser.login().isBlank()) {
                throw new BadRequestException("GitHub returned an incomplete user profile.");
            }

            Optional<GitHubConnection> existingByGithubId = connectionRepository.findByGithubUserId(ghUser.id());
            if (existingByGithubId.isPresent() && !existingByGithubId.get().getUserId().equals(userId)) {
                session.setStatus("FAILED");
                sessionRepository.save(session);
                return buildErrorRedirect(
                        safeReturnTo,
                        "GITHUB_ALREADY_LINKED",
                        "This GitHub account (@" + ghUser.login() + ") is already connected to another DevPulse account."
                );
            }

            GitHubConnection connection = connectionRepository.findByUserId(userId)
                    .orElseGet(GitHubConnection::new);

            connection.setUserId(userId);
            connection.setGithubUserId(ghUser.id());
            connection.setGithubUsername(ghUser.login());
            connection.setGithubDisplayName(ghUser.name() != null && !ghUser.name().isBlank() ? ghUser.name() : ghUser.login());
            connection.setGithubAvatarUrl(ghUser.avatarUrl());
            connection.setGithubProfileUrl(ghUser.htmlUrl() != null ? ghUser.htmlUrl() : "https://github.com/" + ghUser.login());
            connection.setEncryptedAccessToken(encryptionService.encrypt(tokenResult.accessToken()));
            connection.setTokenScope(tokenResult.scope());
            connection.setTokenStatus("CONNECTED");
            connection.setConnectedAt(Instant.now());

            connectionRepository.save(connection);
            repositoryService.evictCache(userId);

            session.setStatus("COMPLETED");
            sessionRepository.save(session);

            log.info("GitHub account connected for DevPulse user {}", userId);
            return properties.getFrontendBaseUrl() + safeReturnTo + "?github=connected";
        } catch (Exception ex) {
            log.warn("GitHub OAuth callback failed for user {}: {}", userId, ex.getMessage());
            session.setStatus("FAILED");
            sessionRepository.save(session);
            return buildErrorRedirect(safeReturnTo, "GITHUB_CONNECT_FAILED", ex.getMessage());
        }
    }

    public GitHubConnectionResponse getConnectionStatus(UUID userId) {
        Optional<GitHubConnection> connOpt = connectionRepository.findByUserId(userId);
        if (connOpt.isEmpty()) {
            return GitHubConnectionResponse.disconnected(properties.isConfigured());
        }

        GitHubConnection conn = connOpt.get();
        int publicCount = 0;
        int privateCount = 0;
        int totalCount = 0;
        String status = conn.getTokenStatus();

        if ("CONNECTED".equalsIgnoreCase(status)) {
            try {
                List<GitHubApiRepo> repos = repositoryService.getAccessibleRepositoriesRaw(userId, false);
                publicCount = (int) repos.stream().filter(r -> !r.isPrivate()).count();
                privateCount = (int) repos.stream().filter(GitHubApiRepo::isPrivate).count();
                totalCount = repos.size();
            } catch (GitHubTokenRevokedException ex) {
                status = "REVOKED";
            } catch (Exception ex) {
                log.debug("Unable to fetch live GitHub repo counts for connection status: {}", ex.getMessage());
            }
        }

        return new GitHubConnectionResponse(
                true,
                properties.isConfigured(),
                status,
                conn.getGithubUserId(),
                conn.getGithubUsername(),
                conn.getGithubDisplayName(),
                conn.getGithubAvatarUrl(),
                conn.getGithubProfileUrl(),
                conn.getTokenScope(),
                conn.getConnectedAt(),
                publicCount,
                privateCount,
                totalCount
        );
    }

    @Transactional
    public void disconnect(UUID userId) {
        Optional<GitHubConnection> connOpt = connectionRepository.findByUserId(userId);
        if (connOpt.isEmpty()) {
            return;
        }

        GitHubConnection conn = connOpt.get();
        try {
            String token = encryptionService.decrypt(conn.getEncryptedAccessToken());
            gitHubApiClient.revokeToken(token);
        } catch (Exception e) {
            log.debug("Skipping remote GitHub token revocation during disconnect");
        }

        connectionRepository.deleteByUserId(userId);
        repositoryService.evictCache(userId);
        log.info("Disconnected GitHub account for DevPulse user {}", userId);
    }

    private String sanitizeReturnTo(String returnTo) {
        if (returnTo == null || returnTo.isBlank()) {
            return "/github";
        }
        String trimmed = returnTo.trim();
        if (ALLOWED_RETURN_PATHS.contains(trimmed)) {
            return trimmed;
        }
        return "/github";
    }

    private String buildErrorRedirect(String returnTo, String errorCode, String message) {
        String safePath = sanitizeReturnTo(returnTo);
        return properties.getFrontendBaseUrl()
                + safePath
                + "?github_error=" + urlEncode(errorCode)
                + "&github_message=" + urlEncode(message);
    }

    private static String urlEncode(String value) {
        if (value == null) return "";
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
