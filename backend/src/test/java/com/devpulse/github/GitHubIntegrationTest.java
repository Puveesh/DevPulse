package com.devpulse.github;

import com.devpulse.auth.dto.RegisterRequest;
import com.devpulse.auth.oauth.OAuthSession;
import com.devpulse.auth.oauth.OAuthSessionRepository;
import com.devpulse.github.GitHubApiClient.GitHubApiRepo;
import com.devpulse.github.GitHubApiClient.GitHubUserProfile;
import com.devpulse.github.GitHubApiClient.OAuthTokenResult;
import com.devpulse.github.dto.GitHubBranchDto;
import com.devpulse.github.dto.GitHubCommitDto;
import com.devpulse.github.dto.GitHubCommitsResponse;
import com.devpulse.github.dto.GitHubContentsResponse;
import com.devpulse.github.dto.GitHubFileResponse;
import com.devpulse.github.dto.GitHubPullRequestDto;
import com.devpulse.github.dto.GitHubPullRequestsResponse;
import com.devpulse.github.dto.GitHubReadmeDto;
import com.devpulse.github.dto.GitHubTreeItemDto;
import com.devpulse.project.Project;
import com.devpulse.project.ProjectRepository;
import com.devpulse.project.ProjectStatus;
import com.devpulse.project.dto.CreateProjectRequest;
import com.devpulse.project.dto.UpdateProjectRequest;
import com.devpulse.user.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class GitHubIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private OAuthSessionRepository sessionRepository;

    @Autowired
    private GitHubConnectionRepository gitHubConnectionRepository;

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private TokenEncryptionService tokenEncryptionService;

    @Autowired
    private GitHubRepositoryService gitHubRepositoryService;

    @MockitoBean
    private GitHubApiClient gitHubApiClient;

    private String userAToken;
    private UUID userAId;

    private static final String FAKE_GH_TOKEN = "gho_super_secret_test_token_12345";

    @BeforeEach
    void setUp() throws Exception {
        projectRepository.deleteAll();
        gitHubConnectionRepository.deleteAll();
        sessionRepository.deleteAll();
        userRepository.deleteAll();

        MvcResult res = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new RegisterRequest(
                                "dev-a@devpulse.io",
                                "SecurePass123!",
                                "Developer A"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode root = objectMapper.readTree(res.getResponse().getContentAsString());
        userAToken = root.path("data").path("accessToken").asText();
        userAId = UUID.fromString(root.path("data").path("user").path("id").asText());
        gitHubRepositoryService.evictCache(userAId);
    }

    private String registerSecondUser(String email, String name) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new RegisterRequest(
                                email,
                                "SecurePass123!",
                                name
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();
    }

    private String connectGitHubForUser(String jwtToken, long ghUserId, String ghLogin) throws Exception {
        MvcResult startRes = mockMvc.perform(get("/api/v1/github/connect")
                        .param("returnTo", "/github")
                        .param("includePrivate", "true")
                        .header("Authorization", "Bearer " + jwtToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.authorizationUrl", containsString("github.com/login/oauth/authorize")))
                .andReturn();

        JsonNode startJson = objectMapper.readTree(startRes.getResponse().getContentAsString());
        String sessionId = startJson.path("data").path("sessionId").asText();
        String state = startJson.path("data").path("state").asText();
        String compositeState = sessionId + ":" + state;

        when(gitHubApiClient.exchangeCodeForToken(eq("gh-code-123"), anyString()))
                .thenReturn(new OAuthTokenResult(FAKE_GH_TOKEN, "read:user,repo", "bearer"));
        when(gitHubApiClient.fetchAuthenticatedUser(FAKE_GH_TOKEN))
                .thenReturn(new GitHubUserProfile(
                        ghUserId,
                        ghLogin,
                        "Octo Developer",
                        "https://avatars.githubusercontent.com/u/1",
                        "https://github.com/" + ghLogin,
                        2,
                        1
                ));

        MvcResult callbackRes = mockMvc.perform(get("/api/v1/github/callback")
                        .param("code", "gh-code-123")
                        .param("state", compositeState))
                .andExpect(status().is3xxRedirection())
                .andReturn();

        return callbackRes.getResponse().getRedirectedUrl();
    }

    private List<GitHubApiRepo> sampleRepos() {
        return List.of(
                new GitHubApiRepo(
                        1001L, "MDEwOlJlcG9zaXRvcnkxMDAx", "devpulse-web", "octodev/devpulse-web",
                        "octodev", "https://avatars.githubusercontent.com/u/1",
                        "Developer productivity platform", false, "public", "TypeScript",
                        42, 7, "main", "https://github.com/octodev/devpulse-web",
                        "2026-01-10T10:00:00Z", "2026-11-30T12:00:00Z"
                ),
                new GitHubApiRepo(
                        1002L, "MDEwOlJlcG9zaXRvcnkxMDAy", "secret-engine", "octodev/secret-engine",
                        "octodev", "https://avatars.githubusercontent.com/u/1",
                        "Private backend core", true, "private", "Java",
                        15, 2, "main", "https://github.com/octodev/secret-engine",
                        "2026-03-01T10:00:00Z", "2026-11-28T08:00:00Z"
                ),
                new GitHubApiRepo(
                        1003L, "MDEwOlJlcG9zaXRvcnkxMDAz", "alpha-cli", "octodev/alpha-cli",
                        "octodev", "https://avatars.githubusercontent.com/u/1",
                        "Go CLI tool", false, "public", "Go",
                        120, 19, "master", "https://github.com/octodev/alpha-cli",
                        "2025-12-01T10:00:00Z", "2026-10-15T09:00:00Z"
                )
        );
    }

    @Test
    void connectRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/v1/github/connect"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void oauthFlowEncryptsTokenAndNeverExposesItToFrontend() throws Exception {
        when(gitHubApiClient.fetchUserRepositories(FAKE_GH_TOKEN)).thenReturn(sampleRepos());

        String redirectUrl = connectGitHubForUser(userAToken, 99001L, "octodev");
        assertNotNull(redirectUrl);
        assertTrue(redirectUrl.endsWith("/github?github=connected"));

        GitHubConnection savedConn = gitHubConnectionRepository.findByUserId(userAId).orElseThrow();
        assertEquals("octodev", savedConn.getGithubUsername());
        assertNotEquals(FAKE_GH_TOKEN, savedConn.getEncryptedAccessToken());
        assertTrue(savedConn.getEncryptedAccessToken().startsWith("v1:"));
        assertEquals(FAKE_GH_TOKEN, tokenEncryptionService.decrypt(savedConn.getEncryptedAccessToken()));

        MvcResult statusRes = mockMvc.perform(get("/api/v1/github/connection")
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.connected", is(true)))
                .andExpect(jsonPath("$.data.username", is("octodev")))
                .andExpect(jsonPath("$.data.publicReposCount", is(2)))
                .andExpect(jsonPath("$.data.privateReposCount", is(1)))
                .andExpect(jsonPath("$.data.totalReposCount", is(3)))
                .andExpect(jsonPath("$", not(containsString(FAKE_GH_TOKEN))))
                .andReturn();

        assertFalse(statusRes.getResponse().getContentAsString().contains(FAKE_GH_TOKEN));
    }

    @Test
    void callbackRejectsTamperedStateAndHandlesUserDenial() throws Exception {
        mockMvc.perform(get("/api/v1/github/callback")
                        .param("code", "abc")
                        .param("state", UUID.randomUUID() + ":wrong-state"))
                .andExpect(status().is3xxRedirection())
                .andExpect(header().string("Location", containsString("github_error=")));

        MvcResult startRes = mockMvc.perform(get("/api/v1/github/connect")
                        .param("returnTo", "/onboarding")
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode json = objectMapper.readTree(startRes.getResponse().getContentAsString());
        String compositeState = json.path("data").path("sessionId").asText() + ":" + json.path("data").path("state").asText();

        mockMvc.perform(get("/api/v1/github/callback")
                        .param("error", "access_denied")
                        .param("error_description", "The user has denied your application access.")
                        .param("state", compositeState))
                .andExpect(status().is3xxRedirection())
                .andExpect(header().string("Location", containsString("/onboarding?github_error=GITHUB_AUTH_DENIED")));

        assertTrue(gitHubConnectionRepository.findByUserId(userAId).isEmpty());
    }

    @Test
    void preventsCrossUserAccountTakeoverAndIsolatesConnections() throws Exception {
        when(gitHubApiClient.fetchUserRepositories(FAKE_GH_TOKEN)).thenReturn(sampleRepos());
        connectGitHubForUser(userAToken, 99001L, "octodev");

        String userBToken = registerSecondUser("dev-b@devpulse.io", "Developer B");

        // User B has no GitHub connection even though User A does
        mockMvc.perform(get("/api/v1/github/connection")
                        .header("Authorization", "Bearer " + userBToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.connected", is(false)));

        // User B tries to link the same GitHub user 99001 -> rejected
        String redirect = connectGitHubForUser(userBToken, 99001L, "octodev");
        assertTrue(redirect.contains("github_error=GITHUB_ALREADY_LINKED"));

        // User B cannot list User A's repositories
        mockMvc.perform(get("/api/v1/github/repositories")
                        .header("Authorization", "Bearer " + userBToken))
                .andExpect(status().isBadRequest());
    }

    @Test
    void listsFiltersSortsAndBrowsesRepositoriesAndFiles() throws Exception {
        when(gitHubApiClient.fetchUserRepositories(FAKE_GH_TOKEN)).thenReturn(sampleRepos());
        connectGitHubForUser(userAToken, 99001L, "octodev");

        // Filter private only
        mockMvc.perform(get("/api/v1/github/repositories")
                        .param("visibility", "private")
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.repositories", hasSize(1)))
                .andExpect(jsonPath("$.data.repositories[0].name", is("secret-engine")));

        // Sort by stars
        mockMvc.perform(get("/api/v1/github/repositories")
                        .param("sort", "stars")
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.repositories[0].name", is("alpha-cli")));

        // Repository details + README
        when(gitHubApiClient.fetchRepositoryById(FAKE_GH_TOKEN, 1001L)).thenReturn(sampleRepos().get(0));
        when(gitHubApiClient.fetchReadme(FAKE_GH_TOKEN, 1001L, "main"))
                .thenReturn(new GitHubReadmeDto("README.md", "README.md", "# DevPulse", "https://github.com/octodev/devpulse-web/blob/main/README.md"));

        mockMvc.perform(get("/api/v1/github/repositories/1001")
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.repository.fullName", is("octodev/devpulse-web")))
                .andExpect(jsonPath("$.data.readme.content", is("# DevPulse")));

        // Branches
        when(gitHubApiClient.fetchBranches(FAKE_GH_TOKEN, 1001L, "main"))
                .thenReturn(List.of(
                        new GitHubBranchDto("main", true, true),
                        new GitHubBranchDto("develop", false, false)
                ));
        mockMvc.perform(get("/api/v1/github/repositories/1001/branches")
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(2)))
                .andExpect(jsonPath("$.data[0].name", is("main")));

        // Contents on-demand
        when(gitHubApiClient.fetchContents(FAKE_GH_TOKEN, 1001L, "frontend/src", "develop"))
                .thenReturn(new GitHubContentsResponse(
                        "frontend/src",
                        "develop",
                        false,
                        List.of(new GitHubTreeItemDto("App.tsx", "frontend/src/App.tsx", "file", 1200, "sha1", "https://github.com/...", null))
                ));
        mockMvc.perform(get("/api/v1/github/repositories/1001/contents")
                        .param("path", "frontend/src")
                        .param("branch", "develop")
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items", hasSize(1)))
                .andExpect(jsonPath("$.data.items[0].name", is("App.tsx")));

        // File content
        when(gitHubApiClient.fetchFile(FAKE_GH_TOKEN, 1001L, "frontend/src/App.tsx", "develop"))
                .thenReturn(new GitHubFileResponse("App.tsx", "frontend/src/App.tsx", "develop", 25, "sha1", "base64", "export function App() {}", false, false, "https://github.com/...", null));
        mockMvc.perform(get("/api/v1/github/repositories/1001/file")
                        .param("path", "frontend/src/App.tsx")
                        .param("branch", "develop")
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", is("export function App() {}")));

        // Commits history
        when(gitHubApiClient.fetchCommits(FAKE_GH_TOKEN, 1001L, "develop", 1, 20))
                .thenReturn(new GitHubCommitsResponse(
                        "develop",
                        false,
                        1,
                        20,
                        false,
                        List.of(new GitHubCommitDto(
                                "abcdef1234567890",
                                "abcdef1",
                                "feat: add github tracking",
                                "feat: add github tracking",
                                "Octo Dev",
                                "octodev",
                                "https://avatars.githubusercontent.com/u/1",
                                "2026-12-01T10:00:00Z",
                                "https://github.com/octodev/devpulse-web/commit/abcdef1234567890"
                        ))
                ));

        mockMvc.perform(get("/api/v1/github/repositories/1001/commits")
                        .param("branch", "develop")
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.commits", hasSize(1)))
                .andExpect(jsonPath("$.data.commits[0].shortSha", is("abcdef1")));

        // Pull requests history
        when(gitHubApiClient.fetchPullRequests(FAKE_GH_TOKEN, 1001L, "all", 1, 20))
                .thenReturn(new GitHubPullRequestsResponse(
                        "all",
                        1,
                        20,
                        false,
                        List.of(new GitHubPullRequestDto(
                                5001L,
                                14,
                                "Add GitHub integration",
                                "closed",
                                true,
                                false,
                                "octodev",
                                "https://avatars.githubusercontent.com/u/1",
                                "feature/github",
                                "main",
                                "2026-11-30T10:00:00Z",
                                "2026-12-01T11:00:00Z",
                                "2026-12-01T11:00:00Z",
                                "https://github.com/octodev/devpulse-web/pull/14",
                                List.of("enhancement")
                        ))
                ));

        mockMvc.perform(get("/api/v1/github/repositories/1001/pulls")
                        .param("state", "all")
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.pullRequests", hasSize(1)))
                .andExpect(jsonPath("$.data.pullRequests[0].number", is(14)))
                .andExpect(jsonPath("$.data.pullRequests[0].merged", is(true)));
    }

    @Test
    void handlesRevokedTokenAndRateLimitCleanly() throws Exception {
        when(gitHubApiClient.fetchUserRepositories(FAKE_GH_TOKEN)).thenReturn(sampleRepos());
        connectGitHubForUser(userAToken, 99001L, "octodev");

        // Rate limit on repository details returns HTTP 429, then revoked token returns HTTP 424
        when(gitHubApiClient.fetchRepositoryById(FAKE_GH_TOKEN, 1001L))
                .thenThrow(new GitHubRateLimitException("GitHub API rate limit exceeded."))
                .thenThrow(new GitHubTokenRevokedException("GitHub authorization expired or was revoked."));

        mockMvc.perform(get("/api/v1/github/repositories/1001")
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isTooManyRequests());

        // Revoked token marks connection REVOKED and returns HTTP 424 (never 401 so DevPulse session stays intact)
        mockMvc.perform(get("/api/v1/github/repositories/1001")
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isFailedDependency());

        GitHubConnection updatedConn = gitHubConnectionRepository.findByUserId(userAId).orElseThrow();
        assertEquals("REVOKED", updatedConn.getTokenStatus());

        mockMvc.perform(get("/api/v1/github/connection")
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.connected", is(true)))
                .andExpect(jsonPath("$.data.status", is("REVOKED")));
    }

    @Test
    void projectLinkingPreventsDuplicatesAndDisconnectPreservesProjects() throws Exception {
        when(gitHubApiClient.fetchUserRepositories(FAKE_GH_TOKEN)).thenReturn(sampleRepos());
        when(gitHubApiClient.fetchRepositoryById(FAKE_GH_TOKEN, 1001L)).thenReturn(sampleRepos().get(0));
        when(gitHubApiClient.fetchRepositoryById(FAKE_GH_TOKEN, 1002L)).thenReturn(sampleRepos().get(1));
        connectGitHubForUser(userAToken, 99001L, "octodev");

        // Create Project 1 linked to repo 1001
        MvcResult createRes = mockMvc.perform(post("/api/v1/projects")
                        .header("Authorization", "Bearer " + userAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateProjectRequest(
                                "DevPulse Web",
                                "Main repo",
                                null,
                                "TypeScript",
                                ProjectStatus.ACTIVE,
                                1001L
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.githubRepoId", is(1001)))
                .andExpect(jsonPath("$.data.githubRepoFullName", is("octodev/devpulse-web")))
                .andExpect(jsonPath("$.data.repositoryUrl", is("https://github.com/octodev/devpulse-web")))
                .andReturn();

        String projectId = objectMapper.readTree(createRes.getResponse().getContentAsString())
                .path("data").path("id").asText();

        // Duplicate repo link on another project returns 409 Conflict
        mockMvc.perform(post("/api/v1/projects")
                        .header("Authorization", "Bearer " + userAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateProjectRequest(
                                "Duplicate Repo Project",
                                "Should fail",
                                null,
                                "TypeScript",
                                ProjectStatus.ACTIVE,
                                1001L
                        ))))
                .andExpect(status().isConflict());

        // Create Project 2 without any repository (optional)
        MvcResult createUnlinkedRes = mockMvc.perform(post("/api/v1/projects")
                        .header("Authorization", "Bearer " + userAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateProjectRequest(
                                "Local Sandbox",
                                "No repo",
                                null,
                                "Java",
                                ProjectStatus.ACTIVE,
                                null
                        ))))
                .andExpect(status().isCreated())
                .andReturn();

        String unlinkedId = objectMapper.readTree(createUnlinkedRes.getResponse().getContentAsString())
                .path("data").path("id").asText();

        // Link existing project to repo 1002
        mockMvc.perform(patch("/api/v1/projects/" + unlinkedId)
                        .header("Authorization", "Bearer " + userAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateProjectRequest(
                                null, null, null, null, null, 1002L, null
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.githubRepoId", is(1002)))
                .andExpect(jsonPath("$.data.githubRepoFullName", is("octodev/secret-engine")));

        // Unlink project 2
        mockMvc.perform(patch("/api/v1/projects/" + unlinkedId)
                        .header("Authorization", "Bearer " + userAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateProjectRequest(
                                null, null, null, null, null, null, true
                        ))))
                .andExpect(status().isOk());

        Project afterUnlink = projectRepository.findById(UUID.fromString(unlinkedId)).orElseThrow();
        assertNull(afterUnlink.getGithubRepoId());

        // Disconnect GitHub -> revokes token, removes connection, preserves Project 1 & its repository reference
        mockMvc.perform(delete("/api/v1/github/connection")
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isOk());

        verify(gitHubApiClient).revokeToken(FAKE_GH_TOKEN);
        assertTrue(gitHubConnectionRepository.findByUserId(userAId).isEmpty());

        Project preservedProject = projectRepository.findById(UUID.fromString(projectId)).orElseThrow();
        assertEquals(1001L, preservedProject.getGithubRepoId());
        assertEquals("octodev/devpulse-web", preservedProject.getGithubRepoFullName());
    }
}
