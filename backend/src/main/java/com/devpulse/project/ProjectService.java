package com.devpulse.project;

import com.devpulse.common.ConflictException;
import com.devpulse.common.ResourceNotFoundException;
import com.devpulse.github.GitHubApiClient.GitHubApiRepo;
import com.devpulse.github.GitHubRepositoryService;
import com.devpulse.project.dto.CreateProjectRequest;
import com.devpulse.project.dto.ProjectResponse;
import com.devpulse.project.dto.UpdateProjectRequest;
import com.devpulse.worklog.WorkSessionRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

@Service
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final WorkSessionRepository workSessionRepository;
    private final GitHubRepositoryService gitHubRepositoryService;

    public ProjectService(ProjectRepository projectRepository,
                          WorkSessionRepository workSessionRepository,
                          GitHubRepositoryService gitHubRepositoryService) {
        this.projectRepository = projectRepository;
        this.workSessionRepository = workSessionRepository;
        this.gitHubRepositoryService = gitHubRepositoryService;
    }

    @Transactional
    public ProjectResponse createProject(CreateProjectRequest request, UUID userId) {
        Project project = new Project(
                userId,
                request.name().trim(),
                request.description() != null ? request.description().trim() : null,
                request.repositoryUrl() != null ? request.repositoryUrl().trim() : null,
                request.techStack() != null ? request.techStack().trim() : null,
                request.status() != null ? request.status() : ProjectStatus.ACTIVE
        );

        if (request.githubRepoId() != null) {
            if (projectRepository.existsByUserIdAndGithubRepoId(userId, request.githubRepoId())) {
                throw new ConflictException("This GitHub repository is already linked to another project in your workspace.");
            }
            GitHubApiRepo repo = gitHubRepositoryService.fetchVerifiedRepository(userId, request.githubRepoId());
            applyGitHubRepoMetadata(project, repo);
        }

        Project savedProject = projectRepository.save(project);
        return ProjectResponse.fromProject(savedProject, null);
    }

    @Transactional(readOnly = true)
    public Page<ProjectResponse> getProjects(UUID userId, ProjectStatus status, String search, Pageable pageable) {
        String trimmedSearch = (search != null && !search.isBlank()) ? search.trim() : null;
        Page<Project> projects;

        if (trimmedSearch == null) {
            if (status == null) {
                projects = projectRepository.findByUserId(userId, pageable);
            } else {
                projects = projectRepository.findByUserIdAndStatus(userId, status, pageable);
            }
        } else {
            String searchPattern = "%" + trimmedSearch + "%";
            projects = projectRepository.findByUserIdWithFilters(userId, status, searchPattern, pageable);
        }

        return projects.map(p -> {
            Instant lastActivity = workSessionRepository
                    .findFirstByProjectIdAndUserIdOrderByStartedAtDesc(p.getId(), userId)
                    .map(s -> s.getEndedAt() != null ? s.getEndedAt() : s.getStartedAt())
                    .orElse(null);
            return ProjectResponse.fromProject(p, lastActivity);
        });
    }

    @Transactional(readOnly = true)
    public ProjectResponse getProjectById(UUID id, UUID userId) {
        Project project = projectRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + id));
        Instant lastActivity = workSessionRepository
                .findFirstByProjectIdAndUserIdOrderByStartedAtDesc(id, userId)
                .map(s -> s.getEndedAt() != null ? s.getEndedAt() : s.getStartedAt())
                .orElse(null);
        return ProjectResponse.fromProject(project, lastActivity);
    }

    @Transactional
    public ProjectResponse updateProject(UUID id, UpdateProjectRequest request, UUID userId) {
        Project project = projectRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + id));

        if (request.name() != null && !request.name().isBlank()) {
            project.setName(request.name().trim());
        }
        if (request.description() != null) {
            project.setDescription(request.description().trim());
        }

        if (Boolean.TRUE.equals(request.unlinkGithub())) {
            project.clearGithubRepository();
            if (request.repositoryUrl() == null) {
                project.setRepositoryUrl(null);
            }
        }

        if (request.githubRepoId() != null) {
            if (projectRepository.existsByUserIdAndGithubRepoIdAndIdNot(userId, request.githubRepoId(), id)) {
                throw new ConflictException("This GitHub repository is already linked to another project in your workspace.");
            }
            GitHubApiRepo repo = gitHubRepositoryService.fetchVerifiedRepository(userId, request.githubRepoId());
            applyGitHubRepoMetadata(project, repo);
        } else if (request.repositoryUrl() != null) {
            String trimmedUrl = request.repositoryUrl().trim();
            if (!Objects.equals(trimmedUrl, project.getRepositoryUrl())) {
                project.clearGithubRepository();
            }
            project.setRepositoryUrl(trimmedUrl.isEmpty() ? null : trimmedUrl);
        }

        if (request.techStack() != null) {
            project.setTechStack(request.techStack().trim());
        }
        if (request.status() != null) {
            project.setStatus(request.status());
        }

        Project updatedProject = projectRepository.save(project);
        Instant lastActivity = workSessionRepository
                .findFirstByProjectIdAndUserIdOrderByStartedAtDesc(id, userId)
                .map(s -> s.getEndedAt() != null ? s.getEndedAt() : s.getStartedAt())
                .orElse(null);
        return ProjectResponse.fromProject(updatedProject, lastActivity);
    }

    private void applyGitHubRepoMetadata(Project project, GitHubApiRepo repo) {
        project.setGithubRepoId(repo.id());
        project.setGithubNodeId(repo.nodeId());
        project.setGithubRepoOwner(repo.owner());
        project.setGithubRepoName(repo.name());
        project.setGithubRepoFullName(repo.fullName());
        project.setGithubDefaultBranch(repo.defaultBranch());
        project.setGithubVisibility(repo.visibility());
        if (repo.htmlUrl() != null && !repo.htmlUrl().isBlank()) {
            project.setRepositoryUrl(repo.htmlUrl());
        }
    }

    @Transactional
    public void deleteProject(UUID id, UUID userId) {
        Project project = projectRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + id));
        projectRepository.delete(project);
    }

    @Transactional(readOnly = true)
    public long countActiveProjects(UUID userId) {
        return projectRepository.countByUserIdAndStatus(userId, ProjectStatus.ACTIVE);
    }

    @Transactional(readOnly = true)
    public long countTotalProjects(UUID userId) {
        return projectRepository.countByUserId(userId);
    }
}

