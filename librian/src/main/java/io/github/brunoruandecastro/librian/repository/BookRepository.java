package io.github.brunoruandecastro.librian.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import io.github.brunoruandecastro.librian.entity.Book;
import io.github.brunoruandecastro.librian.enums.BookStatus;

public interface BookRepository extends JpaRepository<Book, UUID> {
    List<Book> findByUserId(UUID userId);

    long countByUserId(UUID userId);

    long countByUserIdAndStatus(UUID userId, BookStatus status);

    @Query("""
            select b from Book b
            where b.user.id = :userId
              and (:status is null or b.status = :status)
              and (
                   :shelfId is null
                   or exists (
                       select s.id from Shelf s join s.books sb
                       where s.id = :shelfId and s.user.id = :userId and sb.id = b.id
                   )
              )
              and (
                   :q is null or :q = ''
                   or lower(b.title) like lower(concat('%', cast(:q as string), '%'))
                   or lower(b.author) like lower(concat('%', cast(:q as string), '%'))
                   or lower(coalesce(b.publisher, '')) like lower(concat('%', cast(:q as string), '%'))
                   or lower(coalesce(b.isbn, '')) like lower(concat('%', cast(:q as string), '%'))
              )
            """)
    Page<Book> searchByUser(
            @Param("userId") UUID userId,
            @Param("status") BookStatus status,
            @Param("shelfId") UUID shelfId,
            @Param("q") String q,
            Pageable pageable);

    @Query("""
            select
                count(b) as totalBooks,
                coalesce(sum(case when b.status = io.github.brunoruandecastro.librian.enums.BookStatus.READ then 1L else 0L end), 0L) as readBooks,
                coalesce(sum(case when b.status in (
                    io.github.brunoruandecastro.librian.enums.BookStatus.READING,
                    io.github.brunoruandecastro.librian.enums.BookStatus.PAUSED_READING
                ) then 1L else 0L end), 0L) as readingBooks,
                coalesce(sum(case when b.status = io.github.brunoruandecastro.librian.enums.BookStatus.OWNED then 1L else 0L end), 0L) as ownedBooks,
                coalesce(sum(case when b.status = io.github.brunoruandecastro.librian.enums.BookStatus.WISHLIST then 1L else 0L end), 0L) as wishlistBooks,
                coalesce(sum(case when b.status = io.github.brunoruandecastro.librian.enums.BookStatus.DONATING then 1L else 0L end), 0L) as donatingBooks,
                coalesce(sum(case when b.status = io.github.brunoruandecastro.librian.enums.BookStatus.SELLING then 1L else 0L end), 0L) as sellingBooks,
                avg(b.rating) as averageRating,
                coalesce(sum(case when b.status = io.github.brunoruandecastro.librian.enums.BookStatus.READ then coalesce(b.pages, 0) else 0 end), 0L) as pagesRead
            from Book b
            where b.user.id = :userId
            """)
    BookStatsProjection aggregateStatsByUserId(@Param("userId") UUID userId);

    interface BookStatsProjection {
        Long getTotalBooks();
        Long getReadBooks();
        Long getReadingBooks();
        Long getOwnedBooks();
        Long getWishlistBooks();
        Long getDonatingBooks();
        Long getSellingBooks();
        Double getAverageRating();
        Long getPagesRead();
    }
}
