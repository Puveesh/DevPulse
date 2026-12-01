package com.devpulse.github.dto;

public record GitHubTreeItemDto(
        String name,
        String path,
        String type,
        long size,
        String sha,
        String htmlUrl,
        String downloadUrl
) {}
