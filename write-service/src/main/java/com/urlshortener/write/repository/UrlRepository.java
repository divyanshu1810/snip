package com.urlshortener.write.repository;

import com.urlshortener.write.entity.Url;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface UrlRepository extends JpaRepository<Url, Long> {

    Optional<Url> findByShortCodeAndDeletedFalse(String shortCode);

    boolean existsByShortCode(String shortCode);

    Page<Url> findByUserIdAndDeletedFalse(UUID userId, Pageable pageable);

    long countByUserIdAndDeletedFalse(UUID userId);

    @Modifying
    @Transactional
    @Query("UPDATE Url u SET u.clickCount = u.clickCount + 1 WHERE u.shortCode = :shortCode AND u.deleted = false")
    int incrementClickCount(@Param("shortCode") String shortCode);

    @Modifying
    @Transactional
    @Query("UPDATE Url u SET u.clickCount = u.clickCount + 1, u.qrClickCount = u.qrClickCount + 1 WHERE u.shortCode = :shortCode AND u.deleted = false")
    int incrementQrClickCount(@Param("shortCode") String shortCode);
}
