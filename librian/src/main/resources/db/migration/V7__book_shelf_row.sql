-- Persist which physical shelf tier (row) each book sits on, alongside its slot position
ALTER TABLE books ADD COLUMN IF NOT EXISTS shelf_row INTEGER;

CREATE INDEX IF NOT EXISTS idx_books_user_shelf_row_pos
    ON books (user_id, shelf_row, shelf_position);
