package com.devpulse.github.dto;

public record GitHubFileResponse(
        String name,
        String path,
        String branch,
        long size,
        String sha,
        String encoding,
        String content,
        boolean binary,
        boolean truncated,
        String htmlUrl,
        String downloadUrl
) {}
