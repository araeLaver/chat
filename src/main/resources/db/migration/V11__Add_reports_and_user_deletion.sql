-- V11: Add reports table and user deletion fields
-- Compliance with Apple App Store 5.1.1(v) & Google Play UGC Guidelines

-- 1. Add account deletion columns to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;

-- 2. Create reports table for user and message reporting
CREATE TABLE IF NOT EXISTS reports (
    id BIGSERIAL PRIMARY KEY,
    reporter_id BIGINT NOT NULL,
    reported_user_id BIGINT,
    message_id BIGINT,
    room_id VARCHAR(100),
    reason VARCHAR(50) NOT NULL,
    description VARCHAR(1000),
    status VARCHAR(20) DEFAULT 'PENDING' NOT NULL,
    action_taken VARCHAR(50) DEFAULT 'NONE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    reviewed_at TIMESTAMP
);

-- 3. Indexes for fast query and admin dashboards
CREATE INDEX IF NOT EXISTS idx_report_reporter ON reports(reporter_id);
CREATE INDEX IF NOT EXISTS idx_report_reported_user ON reports(reported_user_id);
CREATE INDEX IF NOT EXISTS idx_report_status ON reports(status);
CREATE INDEX IF NOT EXISTS idx_users_is_deleted ON users(is_deleted);
