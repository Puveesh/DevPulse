package com.devpulse.github;

public class GitHubTokenRevokedException extends RuntimeException {
    public GitHubTokenRevokedException(String message) {
        super(message);
    }
}
