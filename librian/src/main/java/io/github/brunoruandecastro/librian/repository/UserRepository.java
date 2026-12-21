package io.github.brunoruandecastro.librian.repository;

import java.util.Date;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import io.github.brunoruandecastro.librian.entity.User;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByEmail(String email);

    Optional<User> findByHandleIgnoreCase(String handle);

    boolean existsByHandleIgnoreCaseAndIdNot(String handle, UUID id);

    boolean existsByPreviousHandleIgnoreCaseAndPreviousHandleReservedUntilAfterAndIdNot(
            String previousHandle,
            Date now,
            UUID id);
}
