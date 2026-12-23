package io.github.brunoruandecastro.librian.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class BookEmbeddingRepository {

    private final JdbcTemplate jdbcTemplate;

    public BookEmbeddingRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Optional<String> findContentHashByBookId(UUID bookId) {
        List<String> rows = jdbcTemplate.query(
                "SELECT content_hash FROM book_embeddings WHERE book_id = ?",
                (rs, rowNum) -> rs.getString("content_hash"),
                bookId);
        return rows.stream().findFirst();
    }

    public void upsert(
            UUID bookId,
            UUID userId,
            String contentHash,
            String contentText,
            float[] embedding) {
        String vectorLiteral = toVectorLiteral(embedding);
        jdbcTemplate.update(
                """
                INSERT INTO book_embeddings (book_id, user_id, content_hash, content_text, embedding, updated_at)
                VALUES (?, ?, ?, ?, CAST(? AS vector), NOW())
                ON CONFLICT (book_id) DO UPDATE SET
                    user_id = EXCLUDED.user_id,
                    content_hash = EXCLUDED.content_hash,
                    content_text = EXCLUDED.content_text,
                    embedding = EXCLUDED.embedding,
                    updated_at = NOW()
                """,
                bookId,
                userId,
                contentHash,
                contentText,
                vectorLiteral);
    }

    public List<BookSimilarityMatch> findSimilarByUser(
            UUID userId,
            float[] queryEmbedding,
            int limit,
            double minSimilarity) {
        String vectorLiteral = toVectorLiteral(queryEmbedding);
        return jdbcTemplate.query(
                """
                SELECT book_id, 1 - (embedding <=> CAST(? AS vector)) AS similarity
                FROM book_embeddings
                WHERE user_id = ?
                  AND 1 - (embedding <=> CAST(? AS vector)) >= ?
                ORDER BY embedding <=> CAST(? AS vector) ASC
                LIMIT ?
                """,
                (rs, rowNum) -> new BookSimilarityMatch(
                        rs.getObject("book_id", UUID.class),
                        rs.getDouble("similarity")),
                vectorLiteral,
                userId,
                vectorLiteral,
                minSimilarity,
                vectorLiteral,
                limit);
    }

    public long countByUserId(UUID userId) {
        Long count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM book_embeddings WHERE user_id = ?",
                Long.class,
                userId);
        return count != null ? count : 0L;
    }

    static String toVectorLiteral(float[] embedding) {
        StringBuilder sb = new StringBuilder(embedding.length * 10 + 2);
        sb.append('[');
        for (int i = 0; i < embedding.length; i++) {
            if (i > 0) {
                sb.append(',');
            }
            sb.append(embedding[i]);
        }
        sb.append(']');
        return sb.toString();
    }

    public record BookSimilarityMatch(UUID bookId, double similarity) {
    }
}
