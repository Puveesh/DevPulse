package com.devpulse.github.dto;

public record GitHubConnectResponse(
        String authorizationUrl,
        String state,
        String sessionId
) {}
