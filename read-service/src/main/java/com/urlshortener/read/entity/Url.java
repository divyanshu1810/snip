package com.urlshortener.read.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

/**
 * Read-only URL entity for the read service.
 * This service never writes to the urls table — only queries it on cache miss.
 */
@Entity
@Table(name = "urls")
public class Url {

    @Id
    private Long id;

    @Column(name = "short_code", nullable = false, unique = true, length = 11)
    private String shortCode;

    @Column(name = "long_url", nullable = false, columnDefinition = "TEXT")
    private String longUrl;

    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "click_count", nullable = false)
    private long clickCount;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "expires_at")
    private Instant expiresAt;

    @Column(nullable = false)
    private boolean deleted;

    // Getters only (read-only entity)

    public Long getId() {
        return id;
    }

    public String getShortCode() {
        return shortCode;
    }

    public String getLongUrl() {
        return longUrl;
    }

    public UUID getUserId() {
        return userId;
    }

    public long getClickCount() {
        return clickCount;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public boolean isDeleted() {
        return deleted;
    }
}
