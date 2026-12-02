package com.devpulse.github.dto;

import java.util.List;

public record GitHubCommitsResponse(
        String branch,
        boolean emptyRepository,
        int page,
        int perPage,
        boolean hasMore,
        List<GitHubCommitDto> commits
) {}
