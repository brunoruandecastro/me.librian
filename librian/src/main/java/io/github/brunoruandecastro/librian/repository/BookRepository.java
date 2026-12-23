package io.github.brunoruandecastro.librian.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import io.github.brunoruandecastro.librian.entity.Book;

public interface BookRepository extends JpaRepository<Book, UUID>, JpaSpecificationExecutor<Book> {
    List<Book> findByUserId(UUID userId);

    long countByUserId(UUID userId);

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
