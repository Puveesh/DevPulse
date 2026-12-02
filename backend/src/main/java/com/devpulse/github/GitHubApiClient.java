package com.devpulse.github;

import com.devpulse.github.dto.GitHubBranchDto;
import com.devpulse.github.dto.GitHubCommitsResponse;
import com.devpulse.github.dto.GitHubContentsResponse;
import com.devpulse.github.dto.GitHubFileResponse;
import com.devpulse.github.dto.GitHubPullRequestsResponse;
import com.devpulse.github.dto.GitHubReadmeDto;

import java.util.List;

public interface GitHubApiClient {

    record OAuthTokenResult(String accessToken, String scope, String tokenType) {}

    record GitHubUserProfile(
            long id,
            String login,
            String name,
            String avatarUrl,
            String htmlUrl,
            int publicRepos,
            int ownedPrivateRepos
    ) {}

    record GitHubApiRepo(
            long id,
            String nodeId,
            String name,
            String fullName,
            String owner,
            String ownerAvatarUrl,
            String description,
            boolean isPrivate,
            String visibility,
            String language,
            int stargazersCount,
            int forksCount,
            String defaultBranch,
            String htmlUrl,
            String createdAt,
            String updatedAt
    ) {}

    OAuthTokenResult exchangeCodeForToken(String code, String redirectUri);

    void revokeToken(String accessToken);

    GitHubUserProfile fetchAuthenticatedUser(String accessToken);

    List<GitHubApiRepo> fetchUserRepositories(String accessToken);

    GitHubApiRepo fetchRepositoryById(String accessToken, long repositoryId);

    List<GitHubBranchDto> fetchBranches(String accessToken, long repositoryId, String defaultBranch);

    GitHubContentsResponse fetchContents(String accessToken, long repositoryId, String path, String branch);

    GitHubFileResponse fetchFile(String accessToken, long repositoryId, String path, String branch);

    GitHubReadmeDto fetchReadme(String accessToken, long repositoryId, String branch);

    GitHubCommitsResponse fetchCommits(String accessToken, long repositoryId, String branch, int page, int perPage);

    GitHubPullRequestsResponse fetchPullRequests(String accessToken, long repositoryId, String state, int page, int perPage);
}
