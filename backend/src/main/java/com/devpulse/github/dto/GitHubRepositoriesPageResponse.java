package com.devpulse.github.dto;

import java.util.List;

public record GitHubRepositoriesPageResponse(
        List<GitHubRepoDto> repositories,
        List<String> languages,
        int totalCount,
        int publicCount,
        int privateCount,
        int page,
        int size,
        boolean hasMore
) {}
