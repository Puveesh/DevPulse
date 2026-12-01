-- Migration V9: Add GitHub OAuth integration, encrypted token storage, and project-repository association (MySQL / H2)

CREATE TABLE github_connections (
    id BINARY(16) NOT NULL,
    user_id BINARY(16) NOT NULL,
    github_user_id BIGINT NOT NULL,
    github_username VARCHAR(100) NOT NULL,
    github_display_name VARCHAR(255),
    github_avatar_url VARCHAR(500),
    github_profile_url VARCHAR(500),
    encrypted_access_token TEXT NOT NULL,
    token_scope VARCHAR(255),
    token_status VARCHAR(50) NOT NULL DEFAULT 'CONNECTED',
    token_expires_at DATETIME(6) NULL,
    connected_at DATETIME(6) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_github_conn_user UNIQUE (user_id),
    CONSTRAINT uk_github_conn_gh_user UNIQUE (github_user_id),
    CONSTRAINT fk_github_conn_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_github_conn_user_id ON github_connections(user_id);

-- Extend oauth_sessions to support GitHub linking state & frontend return path
ALTER TABLE oauth_sessions ADD COLUMN provider VARCHAR(30) NOT NULL DEFAULT 'google';
ALTER TABLE oauth_sessions ADD COLUMN return_to VARCHAR(255) NULL;

-- Extend projects with optional GitHub repository metadata
ALTER TABLE projects ADD COLUMN github_repo_id BIGINT NULL;
ALTER TABLE projects ADD COLUMN github_node_id VARCHAR(100) NULL;
ALTER TABLE projects ADD COLUMN github_repo_owner VARCHAR(100) NULL;
ALTER TABLE projects ADD COLUMN github_repo_name VARCHAR(200) NULL;
ALTER TABLE projects ADD COLUMN github_repo_full_name VARCHAR(300) NULL;
ALTER TABLE projects ADD COLUMN github_default_branch VARCHAR(150) NULL;
ALTER TABLE projects ADD COLUMN github_visibility VARCHAR(30) NULL;

CREATE INDEX idx_projects_user_github_repo ON projects(user_id, github_repo_id);
