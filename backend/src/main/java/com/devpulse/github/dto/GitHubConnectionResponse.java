package com.devpulse.github.dto;

import java.time.Instant;

public record GitHubConnectionResponse(
        boolean connected,
        boolean configured,
        String status,
        Long githubUserId,
        String username,
        String displayName,
        String avatarUrl,
        String profileUrl,
        String scope,
        Instant connectedAt,
        int publicReposCount,
        int privateReposCount,
        int totalReposCount
) {
    public static GitHubConnectionResponse disconnected(boolean configured) {
        return new GitHubConnectionResponse(
                false,
                configured,
                "DISCONNECTED",
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                0,
                0,
                0
        );
    }
}
