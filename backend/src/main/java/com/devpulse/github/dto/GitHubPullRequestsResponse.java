package com.devpulse.github.dto;

import java.util.List;

public record GitHubPullRequestsResponse(
        String state,
        int page,
        int perPage,
        boolean hasMore,
        List<GitHubPullRequestDto> pullRequests
) {}
