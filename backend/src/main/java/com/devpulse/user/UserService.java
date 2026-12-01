package com.devpulse.user;

import com.devpulse.auth.dto.UserResponse;
import com.devpulse.auth.oauth.UserAuthIdentity;
import com.devpulse.auth.oauth.UserAuthIdentityRepository;
import com.devpulse.common.BadRequestException;
import com.devpulse.common.ResourceNotFoundException;
import com.devpulse.github.GitHubConnectionRepository;
import com.devpulse.github.GitHubRepositoryService;
import com.devpulse.project.ProjectRepository;
import com.devpulse.task.TaskRepository;
import com.devpulse.user.dto.DeleteAccountRequest;
import com.devpulse.user.dto.UpdatePreferencesRequest;
import com.devpulse.user.dto.UpdateProfileRequest;
import com.devpulse.worklog.AttachmentMetadataRepository;
import com.devpulse.worklog.DailyNoteRepository;
import com.devpulse.worklog.SessionPauseIntervalRepository;
import com.devpulse.worklog.WorkSession;
import com.devpulse.worklog.WorkSessionRepository;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Base64;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class UserService {

    private static final long MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB
    private static final Set<String> ALLOWED_IMAGE_TYPES = Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"
    );

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final ProjectRepository projectRepository;
    private final TaskRepository taskRepository;
    private final WorkSessionRepository workSessionRepository;
    private final SessionPauseIntervalRepository sessionPauseIntervalRepository;
    private final DailyNoteRepository dailyNoteRepository;
    private final AttachmentMetadataRepository attachmentMetadataRepository;
    private final UserAuthIdentityRepository identityRepository;
    private final com.devpulse.auth.oauth.OAuthSessionRepository oAuthSessionRepository;
    private final GitHubConnectionRepository gitHubConnectionRepository;
    private final GitHubRepositoryService gitHubRepositoryService;

    public UserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            ProjectRepository projectRepository,
            TaskRepository taskRepository,
            WorkSessionRepository workSessionRepository,
            SessionPauseIntervalRepository sessionPauseIntervalRepository,
            DailyNoteRepository dailyNoteRepository,
            AttachmentMetadataRepository attachmentMetadataRepository,
            UserAuthIdentityRepository identityRepository,
            com.devpulse.auth.oauth.OAuthSessionRepository oAuthSessionRepository,
            GitHubConnectionRepository gitHubConnectionRepository,
            GitHubRepositoryService gitHubRepositoryService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.projectRepository = projectRepository;
        this.taskRepository = taskRepository;
        this.workSessionRepository = workSessionRepository;
        this.sessionPauseIntervalRepository = sessionPauseIntervalRepository;
        this.dailyNoteRepository = dailyNoteRepository;
        this.attachmentMetadataRepository = attachmentMetadataRepository;
        this.identityRepository = identityRepository;
        this.oAuthSessionRepository = oAuthSessionRepository;
        this.gitHubConnectionRepository = gitHubConnectionRepository;
        this.gitHubRepositoryService = gitHubRepositoryService;
    }

    @Transactional(readOnly = true)
    public UserResponse getProfile(UUID userId) {
        User user = findUserById(userId);
        return toUserResponse(user);
    }

    @Transactional
    public UserResponse updateProfile(UUID userId, UpdateProfileRequest request) {
        User user = findUserById(userId);

        if (request.displayName() != null && !request.displayName().trim().isEmpty()) {
            user.setDisplayName(request.displayName().trim());
        }

        user.setBio(request.bio());
        user.setProfessionalTitle(request.professionalTitle());
        user.setExperienceLevel(request.experienceLevel());
        user.setProgrammingLanguages(request.programmingLanguages());
        user.setTechnologies(request.technologies());
        user.setGithubUrl(request.githubUrl());
        user.setPortfolioUrl(request.portfolioUrl());
        user.setCurrentFocus(request.currentFocus());

        User saved = userRepository.save(user);
        return toUserResponse(saved);
    }

    @Transactional
    public UserResponse updatePreferences(UUID userId, UpdatePreferencesRequest request) {
        User user = findUserById(userId);

        if (request.timezone() != null && !request.timezone().trim().isEmpty()) {
            user.setTimezone(request.timezone().trim());
        }
        if (request.dateFormat() != null && !request.dateFormat().trim().isEmpty()) {
            user.setDateFormat(request.dateFormat().trim());
        }
        if (request.timeFormat() != null && !request.timeFormat().trim().isEmpty()) {
            user.setTimeFormat(request.timeFormat().trim());
        }
        if (request.weekStartDay() != null && !request.weekStartDay().trim().isEmpty()) {
            user.setWeekStartDay(request.weekStartDay().trim());
        }
        if (request.theme() != null && !request.theme().trim().isEmpty()) {
            user.setTheme(request.theme().trim());
        }

        User saved = userRepository.save(user);
        return toUserResponse(saved);
    }

    @Transactional
    public UserResponse updateAvatarDataUrl(UUID userId, String avatarDataUrl) {
        if (avatarDataUrl == null || avatarDataUrl.trim().isEmpty()) {
            throw new BadRequestException("Avatar image data cannot be empty");
        }

        String trimmed = avatarDataUrl.trim();
        if (!trimmed.startsWith("data:image/")) {
            throw new BadRequestException("Invalid image format. Expected Base64 data URL starting with 'data:image/'");
        }

        // Limit data URL length to ~8MB (approx 5MB binary)
        if (trimmed.length() > 8_000_000) {
            throw new BadRequestException("Avatar image file size exceeds the 5MB limit");
        }

        User user = findUserById(userId);
        user.setProfileImage(trimmed);
        User saved = userRepository.save(user);
        return toUserResponse(saved);
    }

    @Transactional
    public UserResponse updateAvatarMultipart(UUID userId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Uploaded file is empty");
        }

        if (file.getSize() > MAX_AVATAR_BYTES) {
            throw new BadRequestException("Avatar image file size exceeds the 5MB limit");
        }

        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_IMAGE_TYPES.contains(contentType.toLowerCase())) {
            throw new BadRequestException("Invalid file type: " + contentType + ". Allowed types: PNG, JPEG, WEBP, GIF");
        }

        try {
            String base64 = Base64.getEncoder().encodeToString(file.getBytes());
            String dataUrl = "data:" + contentType + ";base64," + base64;

            User user = findUserById(userId);
            user.setProfileImage(dataUrl);
            User saved = userRepository.save(user);
            return toUserResponse(saved);
        } catch (IOException e) {
            throw new BadRequestException("Failed to process uploaded image file: " + e.getMessage());
        }
    }

    @Transactional
    public UserResponse removeAvatar(UUID userId) {
        User user = findUserById(userId);
        user.setProfileImage(null);
        User saved = userRepository.save(user);
        return toUserResponse(saved);
    }

    @Transactional
    public void deleteAccount(UUID userId, DeleteAccountRequest request) {
        User user = findUserById(userId);

        if (request == null || request.confirmation() == null ||
                (!"DELETE".equalsIgnoreCase(request.confirmation().trim()) &&
                 !"DELETE MY ACCOUNT".equalsIgnoreCase(request.confirmation().trim()))) {
            throw new BadRequestException("Confirmation text must match 'DELETE'.");
        }

        // 1. Delete linked identities & GitHub connection
        identityRepository.deleteByUserId(userId);
        gitHubConnectionRepository.deleteByUserId(userId);
        gitHubRepositoryService.evictCache(userId);

        // 2. Delete OAuth sessions for this user
        oAuthSessionRepository.deleteByUserId(userId);

        // 3. Delete session pause intervals for all user sessions
        sessionPauseIntervalRepository.deleteByUserId(userId);
        List<WorkSession> userSessions = workSessionRepository.findByUserIdOrderByStartedAtDesc(userId, Pageable.unpaged()).getContent();
        if (!userSessions.isEmpty()) {
            List<UUID> sessionIds = userSessions.stream().map(WorkSession::getId).toList();
            sessionPauseIntervalRepository.deleteBySessionIdIn(sessionIds);
        }

        // 4. Delete daily notes
        dailyNoteRepository.deleteByUserId(userId);

        // 5. Delete attachments metadata
        attachmentMetadataRepository.deleteByUserId(userId);

        // 6. Delete work sessions
        workSessionRepository.deleteByUserId(userId);

        // 7. Delete tasks
        taskRepository.deleteByUserId(userId);

        // 8. Delete projects
        projectRepository.deleteByUserId(userId);

        // 9. Delete user
        userRepository.delete(user);
        userRepository.flush();

        // 10. Fallback check: if user still exists in database, force direct query deletion
        if (userRepository.existsById(userId)) {
            userRepository.deleteByUserId(userId);
            userRepository.flush();
        }
    }

    private UserResponse toUserResponse(User user) {
        java.util.Optional<UserAuthIdentity> identity = identityRepository.findByUserIdAndProvider(user.getId(), "google");
        return UserResponse.fromUser(
                user,
                identity.isPresent(),
                identity.map(UserAuthIdentity::getProviderEmail).orElse(null)
        );
    }

    private User findUserById(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));
    }
}
