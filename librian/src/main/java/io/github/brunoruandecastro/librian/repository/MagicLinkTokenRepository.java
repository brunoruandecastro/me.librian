package io.github.brunoruandecastro.librian.repository;

import java.util.Date;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import io.github.brunoruandecastro.librian.entity.MagicLinkToken;

public interface MagicLinkTokenRepository extends JpaRepository<MagicLinkToken, UUID> {

    @EntityGraph(attributePaths = "user")
    Optional<MagicLinkToken> findByTokenHash(String tokenHash);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from MagicLinkToken t where t.expiresAt < :cutoff or t.usedAt is not null")
    int deleteExpiredOrUsed(@Param("cutoff") Date cutoff);
}
