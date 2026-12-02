package com.devpulse.github;

import com.devpulse.common.BadRequestException;
import com.devpulse.github.GitHubApiClient.GitHubApiRepo;
import com.devpulse.github.dto.GitHubBranchDto;
import com.devpulse.github.dto.GitHubCommitsResponse;
import com.devpulse.github.dto.GitHubContentsResponse;
import com.devpulse.github.dto.GitHubFileResponse;
import com.devpulse.github.dto.GitHubPullRequestsResponse;
import com.devpulse.github.dto.GitHubReadmeDto;
import com.devpulse.github.dto.GitHubRepoDetailResponse;
import com.devpulse.github.dto.GitHubRepoDto;
import com.devpulse.github.dto.GitHubRepositoriesPageResponse;
import com.devpulse.project.Project;
import com.devpulse.project.ProjectRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class GitHubRepositoryService {

    private static final long CACHE_TTL_MINUTES = 2;

    private record CachedRepoList(List<GitHubApiRepo> repos, Instant expiresAt) {
        boolean isExpired() {
            return Instant.now().isAfter(expiresAt);
        }
    }

    private final GitHubConnectionRepository connectionRepository;
    private final TokenEncryptionService encryptionService;
    private final GitHubApiClient gitHubApiClient;
    private final ProjectRepository projectRepository;
    private final TransactionTemplate requiresNewTx;
    private final Map<UUID, CachedRepoList> repoCache = new ConcurrentHashMap<>();

    public GitHubRepositoryService(GitHubConnectionRepository connectionRepository,
                                   TokenEncryptionService encryptionService,
                                   GitHubApiClient gitHubApiClient,
                                   ProjectRepository projectRepository,
                                   PlatformTransactionManager transactionManager) {
        this.connectionRepository = connectionRepository;
        this.encryptionService = encryptionService;
        this.gitHubApiClient = gitHubApiClient;
        this.projectRepository = projectRepository;
        this.requiresNewTx = new TransactionTemplate(transactionManager);
        this.requiresNewTx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    public void evictCache(UUID userId) {
        if (userId != null) {
            repoCache.remove(userId);
        }
    }

    public List<GitHubApiRepo> getAccessibleRepositoriesRaw(UUID userId, boolean forceRefresh) {
        if (!forceRefresh) {
            CachedRepoList cached = repoCache.get(userId);
            if (cached != null && !cached.isExpired()) {
                return cached.repos();
            }
        }

        String accessToken = requireActiveAccessToken(userId);
        try {
            List<GitHubApiRepo> repos = gitHubApiClient.fetchUserRepositories(accessToken);
            repoCache.put(userId, new CachedRepoList(repos, Instant.now().plus(CACHE_TTL_MINUTES, ChronoUnit.MINUTES)));
            return repos;
        } catch (GitHubTokenRevokedException ex) {
            markConnectionRevoked(userId);
            throw ex;
        }
    }

    public GitHubRepositoriesPageResponse listRepositories(
            UUID userId,
            String search,
            String visibility,
            String language,
            String sort,
            int page,
            int size,
            boolean refresh
    ) {
        List<GitHubApiRepo> allRepos = getAccessibleRepositoriesRaw(userId, refresh);

        int publicCount = (int) allRepos.stream().filter(r -> !r.isPrivate()).count();
        int privateCount = (int) allRepos.stream().filter(GitHubApiRepo::isPrivate).count();

        List<String> languages = allRepos.stream()
                .map(GitHubApiRepo::language)
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .distinct()
                .sorted(String.CASE_INSENSITIVE_ORDER)
                .toList();

        Map<Long, Project> linkedProjectsByRepoId = projectRepository.findByUserIdOrderByUpdatedAtDesc(userId).stream()
                .filter(p -> p.getGithubRepoId() != null)
                .collect(Collectors.toMap(Project::getGithubRepoId, Function.identity(), (first, second) -> first));

        String normalizedSearch = search != null ? search.trim().toLowerCase() : "";
        String normalizedVisibility = visibility != null ? visibility.trim().toLowerCase() : "all";
        String normalizedLanguage = language != null ? language.trim() : "";

        List<GitHubApiRepo> filtered = allRepos.stream()
                .filter(repo -> {
                    if (!normalizedSearch.isEmpty()) {
                        boolean matchesName = repo.name() != null && repo.name().toLowerCase().contains(normalizedSearch);
                        boolean matchesFull = repo.fullName() != null && repo.fullName().toLowerCase().contains(normalizedSearch);
                        boolean matchesDesc = repo.description() != null && repo.description().toLowerCase().contains(normalizedSearch);
                        if (!matchesName && !matchesFull && !matchesDesc) {
                            return false;
                        }
                    }
                    if ("public".equals(normalizedVisibility) && repo.isPrivate()) {
                        return false;
                    }
                    if ("private".equals(normalizedVisibility) && !repo.isPrivate()) {
                        return false;
                    }
                    if (!normalizedLanguage.isEmpty() && !"all".equalsIgnoreCase(normalizedLanguage)) {
                        if (repo.language() == null || !repo.language().equalsIgnoreCase(normalizedLanguage)) {
                            return false;
                        }
                    }
                    return true;
                })
                .sorted(buildComparator(sort))
                .toList();

        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        int totalFiltered = filtered.size();
        int fromIndex = Math.min(safePage * safeSize, totalFiltered);
        int toIndex = Math.min(fromIndex + safeSize, totalFiltered);

        List<GitHubRepoDto> pageItems = filtered.subList(fromIndex, toIndex).stream()
                .map(repo -> toRepoDto(repo, linkedProjectsByRepoId.get(repo.id())))
                .toList();

        boolean hasMore = toIndex < totalFiltered;

        return new GitHubRepositoriesPageResponse(
                pageItems,
                languages,
                totalFiltered,
                publicCount,
                privateCount,
                safePage,
                safeSize,
                hasMore
        );
    }

    public GitHubRepoDetailResponse getRepositoryDetails(UUID userId, long repositoryId, String branch) {
        GitHubApiRepo repo = fetchVerifiedRepository(userId, repositoryId);
        String accessToken = requireActiveAccessToken(userId);
        String targetBranch = (branch != null && !branch.isBlank()) ? branch.trim() : repo.defaultBranch();

        GitHubReadmeDto readme;
        try {
            readme = gitHubApiClient.fetchReadme(accessToken, repositoryId, targetBranch);
        } catch (GitHubTokenRevokedException ex) {
            markConnectionRevoked(userId);
            throw ex;
        }

        Project linkedProject = projectRepository.findByUserIdAndGithubRepoId(userId, repositoryId).orElse(null);
        return new GitHubRepoDetailResponse(toRepoDto(repo, linkedProject), readme);
    }

    public GitHubApiRepo fetchVerifiedRepository(UUID userId, long repositoryId) {
        String accessToken = requireActiveAccessToken(userId);
        try {
            return gitHubApiClient.fetchRepositoryById(accessToken, repositoryId);
        } catch (GitHubTokenRevokedException ex) {
            markConnectionRevoked(userId);
            throw ex;
        }
    }

    public List<GitHubBranchDto> getBranches(UUID userId, long repositoryId) {
        String accessToken = requireActiveAccessToken(userId);
        try {
            GitHubApiRepo repo = gitHubApiClient.fetchRepositoryById(accessToken, repositoryId);
            return gitHubApiClient.fetchBranches(accessToken, repositoryId, repo.defaultBranch());
        } catch (GitHubTokenRevokedException ex) {
            markConnectionRevoked(userId);
            throw ex;
        }
    }

    public GitHubContentsResponse getContents(UUID userId, long repositoryId, String path, String branch) {
        String accessToken = requireActiveAccessToken(userId);
        try {
            String targetBranch = branch;
            if (targetBranch == null || targetBranch.isBlank()) {
                GitHubApiRepo repo = gitHubApiClient.fetchRepositoryById(accessToken, repositoryId);
                targetBranch = repo.defaultBranch();
            }
            return gitHubApiClient.fetchContents(accessToken, repositoryId, path, targetBranch);
        } catch (GitHubTokenRevokedException ex) {
            markConnectionRevoked(userId);
            throw ex;
        }
    }

    public GitHubFileResponse getFileContent(UUID userId, long repositoryId, String path, String branch) {
        String accessToken = requireActiveAccessToken(userId);
        try {
            String targetBranch = branch;
            if (targetBranch == null || targetBranch.isBlank()) {
                GitHubApiRepo repo = gitHubApiClient.fetchRepositoryById(accessToken, repositoryId);
                targetBranch = repo.defaultBranch();
            }
            return gitHubApiClient.fetchFile(accessToken, repositoryId, path, targetBranch);
        } catch (GitHubTokenRevokedException ex) {
            markConnectionRevoked(userId);
            throw ex;
        }
    }

    public GitHubCommitsResponse getCommits(UUID userId, long repositoryId, String branch, int page, int perPage) {
        String accessToken = requireActiveAccessToken(userId);
        try {
            String targetBranch = branch;
            if (targetBranch == null || targetBranch.isBlank()) {
                GitHubApiRepo repo = gitHubApiClient.fetchRepositoryById(accessToken, repositoryId);
                targetBranch = repo.defaultBranch();
            }
            return gitHubApiClient.fetchCommits(accessToken, repositoryId, targetBranch, page, perPage);
        } catch (GitHubTokenRevokedException ex) {
            markConnectionRevoked(userId);
            throw ex;
        }
    }

    public GitHubPullRequestsResponse getPullRequests(UUID userId, long repositoryId, String state, int page, int perPage) {
        String accessToken = requireActiveAccessToken(userId);
        try {
            return gitHubApiClient.fetchPullRequests(accessToken, repositoryId, state, page, perPage);
        } catch (GitHubTokenRevokedException ex) {
            markConnectionRevoked(userId);
            throw ex;
        }
    }

    private String requireActiveAccessToken(UUID userId) {
        GitHubConnection connection = connectionRepository.findByUserId(userId)
                .orElseThrow(() -> new BadRequestException("GitHub account is not connected. Connect your GitHub account to access repositories."));

        if ("REVOKED".equalsIgnoreCase(connection.getTokenStatus())) {
            throw new GitHubTokenRevokedException("GitHub authorization expired or was revoked. Please reconnect your GitHub account.");
        }

        return encryptionService.decrypt(connection.getEncryptedAccessToken());
    }

    public void markConnectionRevoked(UUID userId) {
        evictCache(userId);
        requiresNewTx.executeWithoutResult(status ->
                connectionRepository.findByUserId(userId).ifPresent(conn -> {
                    conn.setTokenStatus("REVOKED");
                    connectionRepository.save(conn);
                })
        );
    }

    private Comparator<GitHubApiRepo> buildComparator(String sort) {
        String normalizedSort = sort != null ? sort.trim().toLowerCase() : "updated";
        return switch (normalizedSort) {
            case "name", "alphabetical" -> Comparator.comparing(GitHubApiRepo::name, String.CASE_INSENSITIVE_ORDER);
            case "stars" -> Comparator.comparingInt(GitHubApiRepo::stargazersCount).reversed()
                    .thenComparing(GitHubApiRepo::name, String.CASE_INSENSITIVE_ORDER);
            default -> Comparator.comparing(
                    (GitHubApiRepo r) -> r.updatedAt() != null ? r.updatedAt() : "",
                    Comparator.reverseOrder()
            ).thenComparing(GitHubApiRepo::name, String.CASE_INSENSITIVE_ORDER);
        };
    }

    private GitHubRepoDto toRepoDto(GitHubApiRepo repo, Project linkedProject) {
        return new GitHubRepoDto(
                repo.id(),
                repo.nodeId(),
                repo.name(),
                repo.fullName(),
                repo.owner(),
                repo.ownerAvatarUrl(),
                repo.description(),
                repo.isPrivate(),
                repo.visibility(),
                repo.language(),
                repo.stargazersCount(),
                repo.forksCount(),
                repo.defaultBranch(),
                repo.htmlUrl(),
                repo.createdAt(),
                repo.updatedAt(),
                linkedProject != null,
                linkedProject != null ? linkedProject.getId().toString() : null,
                linkedProject != null ? linkedProject.getName() : null
        );
    }
}
