package com.devpulse.github.dto;

import java.util.List;

public record GitHubContentsResponse(
        String path,
        String branch,
        boolean emptyRepository,
        List<GitHubTreeItemDto> items
) {}
