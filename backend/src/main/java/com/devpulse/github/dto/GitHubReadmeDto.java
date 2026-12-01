package com.devpulse.github.dto;

public record GitHubReadmeDto(
        String name,
        String path,
        String content,
        String htmlUrl
) {}
