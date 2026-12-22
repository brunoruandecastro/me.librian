-- User-defined physical shelf order per book
ALTER TABLE books ADD COLUMN IF NOT EXISTS shelf_position INTEGER;

CREATE INDEX IF NOT EXISTS idx_books_user_shelf_position
    ON books (user_id, shelf_position);
