package com.devpulse.github.dto;

import java.util.List;

public record GitHubPullRequestDto(
        long id,
        int number,
        String title,
        String state,
        boolean merged,
        boolean draft,
        String authorLogin,
        String authorAvatarUrl,
        String headRef,
        String baseRef,
        String createdAt,
        String updatedAt,
        String mergedAt,
        String htmlUrl,
        List<String> labels
) {}
