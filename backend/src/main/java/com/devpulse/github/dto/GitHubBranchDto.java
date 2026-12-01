package com.devpulse.github.dto;

public record GitHubBranchDto(
        String name,
        boolean isDefault,
        boolean isProtected
) {}
