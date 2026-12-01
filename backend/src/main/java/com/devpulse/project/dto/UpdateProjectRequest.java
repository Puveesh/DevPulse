package com.devpulse.project.dto;

import com.devpulse.project.ProjectStatus;
import jakarta.validation.constraints.Size;

public record UpdateProjectRequest(
        @Size(max = 150, message = "Project name cannot exceed 150 characters")
        String name,

        String description,

        @Size(max = 500, message = "Repository URL cannot exceed 500 characters")
        String repositoryUrl,

        @Size(max = 500, message = "Tech stack cannot exceed 500 characters")
        String techStack,

        ProjectStatus status,

        Long githubRepoId,

        Boolean unlinkGithub
) {
    public UpdateProjectRequest(String name, String description, String repositoryUrl, String techStack, ProjectStatus status) {
        this(name, description, repositoryUrl, techStack, status, null, null);
    }
}

