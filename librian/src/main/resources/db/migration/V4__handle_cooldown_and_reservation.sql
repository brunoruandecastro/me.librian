-- Instagram-style handle policy: 14-day cooldown + 14-day reservation of previous handle
ALTER TABLE users ADD COLUMN IF NOT EXISTS handle_changed_at TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS previous_handle VARCHAR(40);
ALTER TABLE users ADD COLUMN IF NOT EXISTS previous_handle_reserved_until TIMESTAMP;

CREATE INDEX IF NOT EXISTS idx_users_previous_handle_lower
    ON users (LOWER(previous_handle))
    WHERE previous_handle IS NOT NULL;
