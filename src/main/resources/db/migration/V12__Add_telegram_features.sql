-- V12: Add Telegram-style Channels, @handle, Forwarding Restriction, and Message Edit Tracking

ALTER TABLE rooms
    ADD COLUMN IF NOT EXISTS handle VARCHAR(50) UNIQUE,
    ADD COLUMN IF NOT EXISTS disable_forwarding BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_room_handle ON rooms(handle);

ALTER TABLE group_messages
    ADD COLUMN IF NOT EXISTS edited_at TIMESTAMP;
