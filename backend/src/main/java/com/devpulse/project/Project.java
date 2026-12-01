package com.devpulse.project;

import com.devpulse.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;

import java.util.UUID;

@Entity
@Table(name = "projects")
public class Project extends BaseEntity {

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "name", nullable = false, length = 150)
    private String name;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "repository_url", length = 500)
    private String repositoryUrl;

    @Column(name = "tech_stack", length = 500)
    private String techStack;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 50)
    private ProjectStatus status = ProjectStatus.ACTIVE;

    @Column(name = "github_repo_id")
    private Long githubRepoId;

    @Column(name = "github_node_id", length = 100)
    private String githubNodeId;

    @Column(name = "github_repo_owner", length = 100)
    private String githubRepoOwner;

    @Column(name = "github_repo_name", length = 200)
    private String githubRepoName;

    @Column(name = "github_repo_full_name", length = 300)
    private String githubRepoFullName;

    @Column(name = "github_default_branch", length = 150)
    private String githubDefaultBranch;

    @Column(name = "github_visibility", length = 30)
    private String githubVisibility;

    public Project() {
    }

    public Project(UUID userId, String name, String description, String repositoryUrl, String techStack, ProjectStatus status) {
        this.userId = userId;
        this.name = name;
        this.description = description;
        this.repositoryUrl = repositoryUrl;
        this.techStack = techStack;
        this.status = status != null ? status : ProjectStatus.ACTIVE;
    }

    public UUID getUserId() {
        return userId;
    }

    public void setUserId(UUID userId) {
        this.userId = userId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getRepositoryUrl() {
        return repositoryUrl;
    }

    public void setRepositoryUrl(String repositoryUrl) {
        this.repositoryUrl = repositoryUrl;
    }

    public String getTechStack() {
        return techStack;
    }

    public void setTechStack(String techStack) {
        this.techStack = techStack;
    }

    public ProjectStatus getStatus() {
        return status;
    }

    public void setStatus(ProjectStatus status) {
        this.status = status;
    }

    public Long getGithubRepoId() {
        return githubRepoId;
    }

    public void setGithubRepoId(Long githubRepoId) {
        this.githubRepoId = githubRepoId;
    }

    public String getGithubNodeId() {
        return githubNodeId;
    }

    public void setGithubNodeId(String githubNodeId) {
        this.githubNodeId = githubNodeId;
    }

    public String getGithubRepoOwner() {
        return githubRepoOwner;
    }

    public void setGithubRepoOwner(String githubRepoOwner) {
        this.githubRepoOwner = githubRepoOwner;
    }

    public String getGithubRepoName() {
        return githubRepoName;
    }

    public void setGithubRepoName(String githubRepoName) {
        this.githubRepoName = githubRepoName;
    }

    public String getGithubRepoFullName() {
        return githubRepoFullName;
    }

    public void setGithubRepoFullName(String githubRepoFullName) {
        this.githubRepoFullName = githubRepoFullName;
    }

    public String getGithubDefaultBranch() {
        return githubDefaultBranch;
    }

    public void setGithubDefaultBranch(String githubDefaultBranch) {
        this.githubDefaultBranch = githubDefaultBranch;
    }

    public String getGithubVisibility() {
        return githubVisibility;
    }

    public void setGithubVisibility(String githubVisibility) {
        this.githubVisibility = githubVisibility;
    }

    public void clearGithubRepository() {
        this.githubRepoId = null;
        this.githubNodeId = null;
        this.githubRepoOwner = null;
        this.githubRepoName = null;
        this.githubRepoFullName = null;
        this.githubDefaultBranch = null;
        this.githubVisibility = null;
    }
}

