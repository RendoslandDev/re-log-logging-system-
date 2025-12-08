-- ============================================================================
-- COMPLETE DATABASE SCHEMA FOR ERROR TRACKING SYSTEM
-- ============================================================================

-- Drop existing tables (be careful in production!)
DROP TABLE IF EXISTS audit_log CASCADE;
DROP TABLE IF EXISTS admin_users CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;
DROP TABLE IF EXISTS logs CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ============================================================================
-- USERS TABLE (for authentication and multi-tenancy)
-- ============================================================================
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  company VARCHAR(255),
  api_key VARCHAR(255) UNIQUE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_login TIMESTAMP,
  reset_token VARCHAR(255),
  reset_token_expires TIMESTAMP
);

-- Create index for fast API key lookups
CREATE INDEX idx_users_api_key ON users(api_key);
CREATE INDEX idx_users_email ON users(email);

-- ============================================================================
-- SESSIONS TABLE (for JWT/token authentication)
-- ============================================================================
CREATE TABLE sessions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  token VARCHAR(500) UNIQUE NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_sessions_token ON sessions(token);
CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_expires ON sessions(expires_at);

-- ============================================================================
-- LOGS TABLE (main error tracking data)
-- ============================================================================
CREATE TABLE logs (
  id SERIAL PRIMARY KEY,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  level VARCHAR(20) NOT NULL CHECK (level IN ('info', 'warn', 'error', 'debug', 'fatal')),
  message TEXT NOT NULL,

  -- Error Details
  error_type VARCHAR(255),           -- TypeError, ReferenceError, etc.
  error_code VARCHAR(100),            -- Custom error codes
  stack_trace TEXT,                   -- Full stack trace

  -- File/Line Information
  file_path VARCHAR(500),             -- /src/controllers/user.js
  file_name VARCHAR(255),             -- user.js
  line_number INTEGER,                -- Line where error occurred
  column_number INTEGER,              -- Column position
  function_name VARCHAR(255),         -- Function that threw error

  -- Context
  source VARCHAR(255),                -- Service name
  environment VARCHAR(50),            -- production, staging, dev
  hostname VARCHAR(255),              -- Server hostname

  -- User Context
  owner_id INTEGER REFERENCES users(id) ON DELETE CASCADE,  -- Who owns this log
  user_id VARCHAR(100),               -- End-user ID (from their app)
  user_ip VARCHAR(45),                -- IPv4/IPv6
  user_agent TEXT,                    -- Browser/client info

  -- Request Context (if from HTTP request)
  http_method VARCHAR(10),            -- GET, POST, etc.
  http_url TEXT,                      -- Request URL
  http_status INTEGER,                -- Response status code
  request_id VARCHAR(100),            -- Unique request identifier

  -- Code Context
  code_snippet JSONB,                 -- Lines of code around error

  -- Additional Metadata
  metadata JSONB,                     -- Flexible JSON field
  tags TEXT[],                        -- Array of tags for filtering

  -- AI Analysis
  ai_diagnosis JSONB,                 -- Cached AI analysis
  ai_analyzed_at TIMESTAMP,           -- When AI last analyzed

  -- Timestamps
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP,              -- When error was marked resolved
  resolved_by INTEGER REFERENCES users(id)
);

-- ============================================================================
-- LOGS TABLE INDEXES (for performance)
-- ============================================================================
CREATE INDEX idx_logs_timestamp ON logs(timestamp DESC);
CREATE INDEX idx_logs_level ON logs(level);
CREATE INDEX idx_logs_source ON logs(source);
CREATE INDEX idx_logs_owner_id ON logs(owner_id);
CREATE INDEX idx_logs_error_type ON logs(error_type);
CREATE INDEX idx_logs_file_path ON logs(file_path);
CREATE INDEX idx_logs_environment ON logs(environment);
CREATE INDEX idx_logs_tags ON logs USING GIN (tags);
CREATE INDEX idx_logs_metadata ON logs USING GIN (metadata);
CREATE INDEX idx_logs_resolved ON logs(resolved_at) WHERE resolved_at IS NULL;

-- Full-text search on message and stack trace
CREATE INDEX idx_logs_search ON logs USING GIN (
  to_tsvector('english', coalesce(message, '') || ' ' || coalesce(stack_trace, ''))
);

-- Composite index for common queries
CREATE INDEX idx_logs_owner_level_time ON logs(owner_id, level, timestamp DESC);

-- ============================================================================
-- ADMIN_USERS TABLE (legacy - can be merged with users table)
-- ============================================================================
CREATE TABLE IF NOT EXISTS admin_users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  role VARCHAR(50) DEFAULT 'viewer',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_login TIMESTAMP
);

-- ============================================================================
-- AUDIT_LOG TABLE (tracks admin actions)
-- ============================================================================
CREATE TABLE IF NOT EXISTS audit_log (
  id SERIAL PRIMARY KEY,
  admin_user_id INTEGER REFERENCES admin_users(id),
  action VARCHAR(100) NOT NULL,
  target_table VARCHAR(100),
  target_id INTEGER,
  changes JSONB,
  ip_address VARCHAR(45),
  user_agent TEXT,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_log_user ON audit_log(admin_user_id);
CREATE INDEX idx_audit_log_timestamp ON audit_log(timestamp DESC);
CREATE INDEX idx_audit_log_action ON audit_log(action);

-- ============================================================================
-- FUNCTIONS AND TRIGGERS
-- ============================================================================

-- Function to auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update updated_at on logs
CREATE TRIGGER update_logs_updated_at
BEFORE UPDATE ON logs
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Function to clean up expired sessions
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS void AS $$
BEGIN
  DELETE FROM sessions WHERE expires_at < NOW();
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- INSERT DEFAULT USERS (for testing)
-- ============================================================================

-- Default admin user (password: admin123)
INSERT INTO users (email, password_hash, full_name, role, company, api_key)
VALUES (
  'admin@example.com',
  '$2b$10$rKvHYZ7VfVpLqNhKJhL0/.3J9p5YvJxGz6qV/7xPXNzGzN8h8Qe.S',
  'Admin User',
  'admin',
  'System',
  'sk_admin_' || md5(random()::text || clock_timestamp()::text)
) ON CONFLICT (email) DO NOTHING;

-- Default regular user (password: user123)
INSERT INTO users (email, password_hash, full_name, role, company, api_key)
VALUES (
  'user@example.com',
  '$2b$10$8ZqWZ5gK7X2JhLXZqVxK8eK9hQl8BnFQzNxJyPXvHxBzLqYhKFqPm',
  'Regular User',
  'user',
  'Demo Company',
  'sk_user_' || md5(random()::text || clock_timestamp()::text)
) ON CONFLICT (email) DO NOTHING;

-- ============================================================================
-- HELPFUL QUERIES
-- ============================================================================

-- View all users with their API keys
-- SELECT id, email, full_name, role, api_key, created_at FROM users;

-- Count logs by level
-- SELECT level, COUNT(*) FROM logs GROUP BY level ORDER BY COUNT(*) DESC;

-- Recent errors with file info
-- SELECT id, message, file_path, line_number, timestamp
-- FROM logs
-- WHERE level = 'error'
-- ORDER BY timestamp DESC
-- LIMIT 10;

-- Unresolved errors
-- SELECT COUNT(*) FROM logs WHERE level = 'error' AND resolved_at IS NULL;

-- Errors by user
-- SELECT owner_id, COUNT(*) as error_count
-- FROM logs
-- WHERE level = 'error'
-- GROUP BY owner_id
-- ORDER BY error_count DESC;

-- Full-text search example
-- SELECT id, message, ts_rank(to_tsvector('english', message), plainto_tsquery('database')) as rank
-- FROM logs
-- WHERE to_tsvector('english', message) @@ plainto_tsquery('database')
-- ORDER BY rank DESC;

-- ============================================================================
-- MAINTENANCE QUERIES
-- ============================================================================

-- Delete logs older than 30 days
-- DELETE FROM logs WHERE timestamp < NOW() - INTERVAL '30 days';

-- Clean up expired sessions
-- SELECT cleanup_expired_sessions();

-- Vacuum and analyze for performance
-- VACUUM ANALYZE logs;

-- Check table sizes
-- SELECT
--   schemaname,
--   tablename,
--   pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
-- FROM pg_tables
-- WHERE schemaname = 'public'
-- ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

COMMENT ON TABLE logs IS 'Main error tracking table with full context and AI analysis';
COMMENT ON TABLE users IS 'User authentication and API key management';
COMMENT ON TABLE sessions IS 'Active user sessions for authentication';
COMMENT ON TABLE audit_log IS 'Audit trail of admin actions';
