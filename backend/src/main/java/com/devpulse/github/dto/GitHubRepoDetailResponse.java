package com.devpulse.github.dto;

public record GitHubRepoDetailResponse(
        GitHubRepoDto repository,
        GitHubReadmeDto readme
) {}
