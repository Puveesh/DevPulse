package com.devpulse.github.dto;

public record GitHubRepoDto(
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
        String updatedAt,
        boolean alreadyLinkedToProject,
        String linkedProjectId,
        String linkedProjectName
) {}
