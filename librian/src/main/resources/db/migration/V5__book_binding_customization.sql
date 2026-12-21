-- Custom bookbinding appearance per book (optional user override)
ALTER TABLE books ADD COLUMN IF NOT EXISTS spine_color VARCHAR(16);
ALTER TABLE books ADD COLUMN IF NOT EXISTS binding_material VARCHAR(24);
