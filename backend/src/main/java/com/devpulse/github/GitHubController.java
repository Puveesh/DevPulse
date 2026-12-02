package com.devpulse.github;

import com.devpulse.common.ApiResponse;
import com.devpulse.github.dto.GitHubBranchDto;
import com.devpulse.github.dto.GitHubCommitsResponse;
import com.devpulse.github.dto.GitHubConnectResponse;
import com.devpulse.github.dto.GitHubConnectionResponse;
import com.devpulse.github.dto.GitHubContentsResponse;
import com.devpulse.github.dto.GitHubFileResponse;
import com.devpulse.github.dto.GitHubPullRequestsResponse;
import com.devpulse.github.dto.GitHubRepoDetailResponse;
import com.devpulse.github.dto.GitHubRepositoriesPageResponse;
import com.devpulse.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/v1/github")
@Tag(name = "GitHub Integration", description = "Endpoints for GitHub OAuth connection and repository browsing")
@SecurityRequirement(name = "bearerAuth")
public class GitHubController {

    private final GitHubOAuthService gitHubOAuthService;
    private final GitHubRepositoryService gitHubRepositoryService;

    public GitHubController(GitHubOAuthService gitHubOAuthService,
                            GitHubRepositoryService gitHubRepositoryService) {
        this.gitHubOAuthService = gitHubOAuthService;
        this.gitHubRepositoryService = gitHubRepositoryService;
    }

    @GetMapping("/connect")
    @Operation(summary = "Start GitHub OAuth connection", description = "Creates a CSRF-protected OAuth session and returns the GitHub authorization URL")
    public ResponseEntity<ApiResponse<GitHubConnectResponse>> connect(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "/github") String returnTo,
            @RequestParam(defaultValue = "true") boolean includePrivate) {
        GitHubConnectResponse response = gitHubOAuthService.startConnect(principal.getId(), returnTo, includePrivate);
        return ResponseEntity.ok(ApiResponse.success("GitHub authorization URL generated", response));
    }

    @GetMapping("/callback")
    @Operation(summary = "GitHub OAuth callback", description = "Exchanges authorization code, verifies user session, stores encrypted token, and redirects to frontend")
    public void callback(
            @RequestParam(value = "code", required = false) String code,
            @RequestParam(value = "state", required = false) String state,
            @RequestParam(value = "error", required = false) String error,
            @RequestParam(value = "error_description", required = false) String errorDescription,
            HttpServletResponse response) throws IOException {
        String targetUrl = gitHubOAuthService.handleCallback(code, state, error, errorDescription);
        response.sendRedirect(targetUrl);
    }

    @GetMapping("/connection")
    @Operation(summary = "Get GitHub connection status", description = "Returns the authenticated user's GitHub connection status, profile, and repository counts")
    public ResponseEntity<ApiResponse<GitHubConnectionResponse>> getConnection(
            @AuthenticationPrincipal UserPrincipal principal) {
        GitHubConnectionResponse response = gitHubOAuthService.getConnectionStatus(principal.getId());
        return ResponseEntity.ok(ApiResponse.success("GitHub connection status retrieved", response));
    }

    @DeleteMapping("/connection")
    @Operation(summary = "Disconnect GitHub account", description = "Revokes and removes stored GitHub OAuth connection while preserving DevPulse projects")
    public ResponseEntity<ApiResponse<Void>> disconnect(
            @AuthenticationPrincipal UserPrincipal principal) {
        gitHubOAuthService.disconnect(principal.getId());
        return ResponseEntity.ok(ApiResponse.success("GitHub account disconnected successfully", null));
    }

    @GetMapping("/repositories")
    @Operation(summary = "List GitHub repositories", description = "Lists accessible GitHub repositories with search, visibility/language filtering, sorting, and pagination")
    public ResponseEntity<ApiResponse<GitHubRepositoriesPageResponse>> listRepositories(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "all") String visibility,
            @RequestParam(required = false) String language,
            @RequestParam(defaultValue = "updated") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size,
            @RequestParam(defaultValue = "false") boolean refresh) {
        GitHubRepositoriesPageResponse response = gitHubRepositoryService.listRepositories(
                principal.getId(), search, visibility, language, sort, page, size, refresh);
        return ResponseEntity.ok(ApiResponse.success("GitHub repositories retrieved", response));
    }

    @GetMapping("/repositories/{repositoryId}")
    @Operation(summary = "Get GitHub repository details", description = "Returns metadata and optional README preview for a repository accessible to the connected GitHub account")
    public ResponseEntity<ApiResponse<GitHubRepoDetailResponse>> getRepositoryDetails(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable long repositoryId,
            @RequestParam(required = false) String branch) {
        GitHubRepoDetailResponse response = gitHubRepositoryService.getRepositoryDetails(principal.getId(), repositoryId, branch);
        return ResponseEntity.ok(ApiResponse.success("Repository details retrieved", response));
    }

    @GetMapping("/repositories/{repositoryId}/branches")
    @Operation(summary = "List repository branches", description = "Returns branches for the specified GitHub repository")
    public ResponseEntity<ApiResponse<List<GitHubBranchDto>>> getBranches(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable long repositoryId) {
        List<GitHubBranchDto> branches = gitHubRepositoryService.getBranches(principal.getId(), repositoryId);
        return ResponseEntity.ok(ApiResponse.success("Repository branches retrieved", branches));
    }

    @GetMapping("/repositories/{repositoryId}/contents")
    @Operation(summary = "Get repository directory contents", description = "Loads a single directory's contents on demand for the specified path and branch")
    public ResponseEntity<ApiResponse<GitHubContentsResponse>> getContents(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable long repositoryId,
            @RequestParam(defaultValue = "") String path,
            @RequestParam(required = false) String branch) {
        GitHubContentsResponse contents = gitHubRepositoryService.getContents(principal.getId(), repositoryId, path, branch);
        return ResponseEntity.ok(ApiResponse.success("Repository contents retrieved", contents));
    }

    @GetMapping("/repositories/{repositoryId}/file")
    @Operation(summary = "Get repository file content", description = "Fetches and decodes file content for a specified path and branch")
    public ResponseEntity<ApiResponse<GitHubFileResponse>> getFile(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable long repositoryId,
            @RequestParam String path,
            @RequestParam(required = false) String branch) {
        GitHubFileResponse file = gitHubRepositoryService.getFileContent(principal.getId(), repositoryId, path, branch);
        return ResponseEntity.ok(ApiResponse.success("Repository file retrieved", file));
    }

    @GetMapping("/repositories/{repositoryId}/commits")
    @Operation(summary = "Get repository commit history", description = "Fetches paginated commit history for a repository branch")
    public ResponseEntity<ApiResponse<GitHubCommitsResponse>> getCommits(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable long repositoryId,
            @RequestParam(required = false) String branch,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int perPage) {
        GitHubCommitsResponse commits = gitHubRepositoryService.getCommits(principal.getId(), repositoryId, branch, page, perPage);
        return ResponseEntity.ok(ApiResponse.success("Repository commits retrieved", commits));
    }

    @GetMapping("/repositories/{repositoryId}/pulls")
    @Operation(summary = "Get repository pull request history", description = "Fetches paginated pull request history for a repository")
    public ResponseEntity<ApiResponse<GitHubPullRequestsResponse>> getPullRequests(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable long repositoryId,
            @RequestParam(defaultValue = "all") String state,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int perPage) {
        GitHubPullRequestsResponse pulls = gitHubRepositoryService.getPullRequests(principal.getId(), repositoryId, state, page, perPage);
        return ResponseEntity.ok(ApiResponse.success("Repository pull requests retrieved", pulls));
    }
}
