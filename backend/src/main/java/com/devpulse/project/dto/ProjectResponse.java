package com.devpulse.project.dto;

import com.devpulse.project.Project;
import com.devpulse.project.ProjectStatus;

import java.time.Instant;
import java.util.UUID;

public record ProjectResponse(
        UUID id,
        UUID userId,
        String name,
        String description,
        String repositoryUrl,
        String techStack,
        ProjectStatus status,
        Instant createdAt,
        Instant updatedAt,
        Instant lastActivity,
        Long githubRepoId,
        String githubNodeId,
        String githubRepoOwner,
        String githubRepoName,
        String githubRepoFullName,
        String githubDefaultBranch,
        String githubVisibility
) {
    public static ProjectResponse fromProject(Project project) {
        return fromProject(project, null);
    }

    public static ProjectResponse fromProject(Project project, Instant lastActivity) {
        return new ProjectResponse(
                project.getId(),
                project.getUserId(),
                project.getName(),
                project.getDescription(),
                project.getRepositoryUrl(),
                project.getTechStack(),
                project.getStatus(),
                project.getCreatedAt(),
                project.getUpdatedAt(),
                lastActivity,
                project.getGithubRepoId(),
                project.getGithubNodeId(),
                project.getGithubRepoOwner(),
                project.getGithubRepoName(),
                project.getGithubRepoFullName(),
                project.getGithubDefaultBranch(),
                project.getGithubVisibility()
        );
    }
}

