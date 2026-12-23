-- Enable pgvector extension and create semantic embeddings table for books
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS book_embeddings (
    book_id UUID PRIMARY KEY REFERENCES books(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content_hash VARCHAR(64) NOT NULL,
    content_text TEXT NOT NULL,
    embedding vector(768) NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_book_embeddings_user_id
    ON book_embeddings (user_id);

CREATE INDEX IF NOT EXISTS idx_book_embeddings_hnsw
    ON book_embeddings USING hnsw (embedding vector_cosine_ops);
