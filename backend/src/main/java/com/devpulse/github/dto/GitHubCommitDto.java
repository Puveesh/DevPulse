package com.devpulse.github.dto;

public record GitHubCommitDto(
        String sha,
        String shortSha,
        String title,
        String message,
        String authorName,
        String authorLogin,
        String authorAvatarUrl,
        String committedAt,
        String htmlUrl
) {}
