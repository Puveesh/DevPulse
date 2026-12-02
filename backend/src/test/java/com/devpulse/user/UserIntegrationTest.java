package com.devpulse.user;

import com.devpulse.auth.dto.AuthResponse;
import com.devpulse.auth.dto.RegisterRequest;
import com.devpulse.common.ApiResponse;
import com.devpulse.user.dto.AvatarUploadRequest;
import com.devpulse.user.dto.UpdatePreferencesRequest;
import com.devpulse.user.dto.UpdateProfileRequest;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class UserIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private com.devpulse.project.ProjectRepository projectRepository;

    @Autowired
    private com.devpulse.task.TaskRepository taskRepository;

    @Autowired
    private com.devpulse.worklog.WorkSessionRepository workSessionRepository;

    @Autowired
    private com.devpulse.worklog.SessionPauseIntervalRepository sessionPauseIntervalRepository;

    @Autowired
    private com.devpulse.worklog.DailyNoteRepository dailyNoteRepository;

    @Autowired
    private com.devpulse.worklog.AttachmentMetadataRepository attachmentMetadataRepository;

    @Autowired
    private com.devpulse.auth.oauth.OAuthSessionRepository oAuthSessionRepository;

    @Autowired
    private com.devpulse.auth.oauth.UserAuthIdentityRepository identityRepository;

    @BeforeEach
    void setUp() {
        userRepository.deleteAll();
    }

    private String registerAndGetToken(String email, String name) throws Exception {
        RegisterRequest request = new RegisterRequest(email, "StrongPass123!", name);
        MvcResult result = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andReturn();

        String responseBody = result.getResponse().getContentAsString();
        ApiResponse<AuthResponse> apiResponse = objectMapper.readValue(
                responseBody,
                new TypeReference<>() {}
        );
        return apiResponse.data().accessToken();
    }

    @Test
    void testGetProfileSuccess() throws Exception {
        String token = registerAndGetToken("dev@devpulse.io", "Dev User");

        mockMvc.perform(get("/api/v1/users/profile")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.email", is("dev@devpulse.io")))
                .andExpect(jsonPath("$.data.displayName", is("Dev User")))
                .andExpect(jsonPath("$.data.accountStatus", is("ACTIVE")))
                .andExpect(jsonPath("$.data.theme", is("dark")));
    }

    @Test
    void testUpdateProfileSuccess() throws Exception {
        String token = registerAndGetToken("octo@devpulse.io", "Octo Cat");

        UpdateProfileRequest updateReq = new UpdateProfileRequest(
                "Octo Senior",
                "Full-stack engineer passionate about desktop apps and distributed systems.",
                "Senior Software Architect",
                "Professional",
                "Java, TypeScript, Go",
                "React, Spring Boot, Docker, Electron",
                "https://github.com/octocat",
                "https://octo.dev",
                "Building high-performance telemetry desktop applications."
        );

        mockMvc.perform(put("/api/v1/users/profile")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.displayName", is("Octo Senior")))
                .andExpect(jsonPath("$.data.bio", is("Full-stack engineer passionate about desktop apps and distributed systems.")))
                .andExpect(jsonPath("$.data.professionalTitle", is("Senior Software Architect")))
                .andExpect(jsonPath("$.data.experienceLevel", is("Professional")))
                .andExpect(jsonPath("$.data.programmingLanguages", is("Java, TypeScript, Go")))
                .andExpect(jsonPath("$.data.technologies", is("React, Spring Boot, Docker, Electron")))
                .andExpect(jsonPath("$.data.githubUrl", is("https://github.com/octocat")))
                .andExpect(jsonPath("$.data.portfolioUrl", is("https://octo.dev")))
                .andExpect(jsonPath("$.data.currentFocus", is("Building high-performance telemetry desktop applications.")));
    }

    @Test
    void testUpdatePreferencesSuccess() throws Exception {
        String token = registerAndGetToken("pref@devpulse.io", "Pref User");

        UpdatePreferencesRequest prefReq = new UpdatePreferencesRequest(
                "Asia/Kolkata",
                "DD/MM/YYYY",
                "12-hour",
                "Sunday",
                "dark"
        );

        mockMvc.perform(put("/api/v1/users/preferences")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(prefReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.timezone", is("Asia/Kolkata")))
                .andExpect(jsonPath("$.data.dateFormat", is("DD/MM/YYYY")))
                .andExpect(jsonPath("$.data.timeFormat", is("12-hour")))
                .andExpect(jsonPath("$.data.weekStartDay", is("Sunday")));
    }

    @Test
    void testUploadAvatarDataUrlAndRemove() throws Exception {
        String token = registerAndGetToken("avatar@devpulse.io", "Avatar User");

        String fakeDataUrl = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
        AvatarUploadRequest uploadReq = new AvatarUploadRequest(fakeDataUrl);

        mockMvc.perform(post("/api/v1/users/profile/avatar")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(uploadReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.profileImage", is(fakeDataUrl)));

        // Remove avatar
        mockMvc.perform(delete("/api/v1/users/profile/avatar")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.profileImage", nullValue()));
    }

    @Test
    void testUploadAvatarMultipartSuccess() throws Exception {
        String token = registerAndGetToken("multipart@devpulse.io", "Multipart User");

        MockMultipartFile file = new MockMultipartFile(
                "file",
                "avatar.png",
                "image/png",
                new byte[]{1, 2, 3, 4, 5}
        );

        mockMvc.perform(multipart("/api/v1/users/profile/avatar")
                        .file(file)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.profileImage", org.hamcrest.Matchers.startsWith("data:image/png;base64,")));
    }

    @Test
    void testUpdateProfileValidationFailureOnInvalidUrl() throws Exception {
        String token = registerAndGetToken("invalid@devpulse.io", "Invalid User");

        UpdateProfileRequest invalidReq = new UpdateProfileRequest(
                "Valid Name",
                "Valid bio",
                "Title",
                "Beginner",
                "Java",
                "React",
                "not-a-valid-url",
                "neither-is-this",
                "Focus"
        );

        mockMvc.perform(put("/api/v1/users/profile")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidReq)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success", is(false)));
    }

    @Test
    void testDeleteAccount_Success() throws Exception {
        String token = registerAndGetToken("delete-me@devpulse.io", "To Be Deleted");
        User user = userRepository.findByEmail("delete-me@devpulse.io").orElseThrow();

        com.devpulse.user.dto.DeleteAccountRequest req = new com.devpulse.user.dto.DeleteAccountRequest(
                "DELETE"
        );

        mockMvc.perform(delete("/api/v1/users/account")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)));

        org.junit.jupiter.api.Assertions.assertTrue(userRepository.findById(user.getId()).isEmpty());
    }

    @Test
    void testDeleteAccount_LegacyPhraseAlsoSucceedsWithoutPassword() throws Exception {
        String token = registerAndGetToken("legacy-del@devpulse.io", "Legacy Del");
        User user = userRepository.findByEmail("legacy-del@devpulse.io").orElseThrow();

        com.devpulse.user.dto.DeleteAccountRequest req = new com.devpulse.user.dto.DeleteAccountRequest(
                "DELETE MY ACCOUNT"
        );

        mockMvc.perform(delete("/api/v1/users/account")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)));

        org.junit.jupiter.api.Assertions.assertTrue(userRepository.findById(user.getId()).isEmpty());
    }

    @Test
    void testDeleteAccount_DeletesUserAndAllRelatedRecords() throws Exception {
        String token = registerAndGetToken("full-records@devpulse.io", "Full Records User");
        User user = userRepository.findByEmail("full-records@devpulse.io").orElseThrow();
        java.util.UUID userId = user.getId();

        // 1. Create a project
        com.devpulse.project.Project project = projectRepository.save(new com.devpulse.project.Project(
                userId, "My Project", "Desc", "https://github.com/foo", "Java", com.devpulse.project.ProjectStatus.ACTIVE
        ));

        // 2. Create a task
        com.devpulse.task.Task task = taskRepository.save(new com.devpulse.task.Task(
                userId, project.getId(), "Task 1", "Desc",
                com.devpulse.task.TaskStatus.IN_PROGRESS, com.devpulse.task.TaskPriority.HIGH, java.time.Instant.now()
        ));

        // 3. Create a work session
        com.devpulse.worklog.WorkSession session = workSessionRepository.save(new com.devpulse.worklog.WorkSession(
                userId, project.getId(), task.getId(), "Session 1", "Notes", java.time.Instant.now()
        ));

        // 4. Create pause interval
        com.devpulse.worklog.SessionPauseInterval interval = new com.devpulse.worklog.SessionPauseInterval(
                session.getId(), java.time.Instant.now()
        );
        interval.setResumedAt(java.time.Instant.now().plusSeconds(60));
        sessionPauseIntervalRepository.save(interval);

        // 5. Create daily note
        dailyNoteRepository.save(new com.devpulse.worklog.DailyNote(
                userId, project.getId(), java.time.LocalDate.now(), "Daily note content"
        ));

        // 6. Create attachment metadata
        attachmentMetadataRepository.save(new com.devpulse.worklog.AttachmentMetadata(
                userId, project.getId(), "doc.pdf", "application/pdf", "keys/doc.pdf", 1024L
        ));

        // 7. Create OAuth session
        com.devpulse.auth.oauth.OAuthSession oauthSession = new com.devpulse.auth.oauth.OAuthSession(
                "state-12345", "WEB", "LOGIN", "code-chall", "code-verif", userId, java.time.Instant.now().plusSeconds(300)
        );
        oAuthSessionRepository.save(oauthSession);

        // 8. Create OAuth identity
        identityRepository.save(new com.devpulse.auth.oauth.UserAuthIdentity(
                user, "google", "sub-12345", "google@devpulse.io", true
        ));

        com.devpulse.user.dto.DeleteAccountRequest req = new com.devpulse.user.dto.DeleteAccountRequest(
                "DELETE"
        );

        mockMvc.perform(delete("/api/v1/users/account")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)));

        // Verify User is gone
        org.junit.jupiter.api.Assertions.assertTrue(userRepository.findById(userId).isEmpty(), "User must be deleted");

        // Verify all related records are gone
        org.junit.jupiter.api.Assertions.assertTrue(projectRepository.findByUserIdOrderByUpdatedAtDesc(userId).isEmpty(), "Projects must be deleted");
        org.junit.jupiter.api.Assertions.assertTrue(taskRepository.findByUserId(userId).isEmpty(), "Tasks must be deleted");
        org.junit.jupiter.api.Assertions.assertTrue(workSessionRepository.findTop10ByUserIdOrderByStartedAtDesc(userId).isEmpty(), "Sessions must be deleted");
        org.junit.jupiter.api.Assertions.assertTrue(sessionPauseIntervalRepository.findBySessionIdOrderByPausedAtAsc(session.getId()).isEmpty(), "Pause intervals must be deleted");
        org.junit.jupiter.api.Assertions.assertTrue(dailyNoteRepository.findByUserIdOrderByNoteDateDesc(userId).isEmpty(), "Daily notes must be deleted");
        org.junit.jupiter.api.Assertions.assertEquals(0L, attachmentMetadataRepository.countByUserId(userId), "Attachments must be deleted");
        org.junit.jupiter.api.Assertions.assertTrue(identityRepository.findByUserIdAndProvider(userId, "google").isEmpty(), "Identities must be deleted");
        org.junit.jupiter.api.Assertions.assertTrue(oAuthSessionRepository.findByState("state-12345").isEmpty(), "OAuth session must be deleted");
    }

    @Test
    void testDeleteAccount_QueryParamWithoutBodySucceeds() throws Exception {
        String token = registerAndGetToken("query-param-del@devpulse.io", "Query Param User");
        User user = userRepository.findByEmail("query-param-del@devpulse.io").orElseThrow();

        mockMvc.perform(delete("/api/v1/users/account?confirmation=DELETE")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)));

        org.junit.jupiter.api.Assertions.assertTrue(userRepository.findById(user.getId()).isEmpty());
    }

    @Test
    void testDeleteAccount_PostEndpointSucceeds() throws Exception {
        String token = registerAndGetToken("post-del@devpulse.io", "Post Endpoint User");
        User user = userRepository.findByEmail("post-del@devpulse.io").orElseThrow();

        com.devpulse.user.dto.DeleteAccountRequest req = new com.devpulse.user.dto.DeleteAccountRequest(
                "DELETE"
        );

        mockMvc.perform(post("/api/v1/users/account/delete")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)));

        org.junit.jupiter.api.Assertions.assertTrue(userRepository.findById(user.getId()).isEmpty());
    }

    @Test
    void testDeleteAccount_InvalidConfirmationPhraseFails() throws Exception {
        String token = registerAndGetToken("wrong-confirm@devpulse.io", "Wrong Confirm");

        com.devpulse.user.dto.DeleteAccountRequest req = new com.devpulse.user.dto.DeleteAccountRequest(
                "NOT_DELETE"
        );

        mockMvc.perform(delete("/api/v1/users/account")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success", is(false)));
    }

    @Test
    void testDeleteAccount_CorsPreflightAllowsXConfirmationHeader() throws Exception {
        mockMvc.perform(options("/api/v1/users/account")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "DELETE")
                        .header("Access-Control-Request-Headers", "authorization,content-type,x-confirmation"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
    }
}
