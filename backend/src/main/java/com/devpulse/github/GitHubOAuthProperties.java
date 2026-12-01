package com.devpulse.github;

import com.devpulse.auth.oauth.GoogleOAuthProperties;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "app.oauth.github")
public class GitHubOAuthProperties {

    private final GoogleOAuthProperties googleOAuthProperties;

    private String clientId = "";
    private String clientSecret = "";
    private String redirectUri = "http://localhost:8081/api/v1/github/callback";
    private String encryptionKey = "";
    private String frontendBaseUrl = "";

    public GitHubOAuthProperties(GoogleOAuthProperties googleOAuthProperties) {
        this.googleOAuthProperties = googleOAuthProperties;
    }

    public String getClientId() {
        return clientId != null ? clientId.trim() : "";
    }

    public void setClientId(String clientId) {
        this.clientId = clientId;
    }

    public String getClientSecret() {
        return clientSecret != null ? clientSecret.trim() : "";
    }

    public void setClientSecret(String clientSecret) {
        this.clientSecret = clientSecret;
    }

    public String getRedirectUri() {
        if (redirectUri != null && !redirectUri.trim().isEmpty()) {
            return redirectUri.trim();
        }
        return "http://localhost:8081/api/v1/github/callback";
    }

    public void setRedirectUri(String redirectUri) {
        this.redirectUri = redirectUri;
    }

    public String getEncryptionKey() {
        return encryptionKey != null ? encryptionKey.trim() : "";
    }

    public void setEncryptionKey(String encryptionKey) {
        this.encryptionKey = encryptionKey;
    }

    public String getFrontendBaseUrl() {
        if (frontendBaseUrl != null && !frontendBaseUrl.trim().isEmpty()) {
            return frontendBaseUrl.trim().replaceAll("/+$", "");
        }
        String derived = googleOAuthProperties.getFrontendBaseUrl();
        return (derived != null && !derived.isBlank()) ? derived : "http://localhost:5173";
    }

    public void setFrontendBaseUrl(String frontendBaseUrl) {
        this.frontendBaseUrl = frontendBaseUrl;
    }

    public boolean isConfigured() {
        return !getClientId().isEmpty() && !getClientSecret().isEmpty();
    }
}
