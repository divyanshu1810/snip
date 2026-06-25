package com.urlshortener.read.cache;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.util.concurrent.TimeUnit;

/**
 * Redis-backed read-through cache for URL lookups.
 * <p>
 * Strategy:
 * 1. Check Redis for key "url:{shortCode}"
 * 2. Cache hit → return longUrl immediately
 * 3. Cache miss → caller fetches from DB, then calls put() to populate cache
 * <p>
 * Redis is configured with maxmemory + allkeys-lru eviction policy,
 * so least-recently-used entries are evicted automatically under memory pressure.
 */
@Service
public class UrlCacheService {

    private static final Logger log = LoggerFactory.getLogger(UrlCacheService.class);
    private static final String KEY_PREFIX = "url:";

    private final StringRedisTemplate redisTemplate;
    private final long ttlHours;

    public UrlCacheService(
            StringRedisTemplate redisTemplate,
            @Value("${cache.ttl-hours}") long ttlHours) {
        this.redisTemplate = redisTemplate;
        this.ttlHours = ttlHours;
    }

    /**
     * Get a URL from the cache.
     *
     * @param shortCode the short code to look up
     * @return the long URL if found in cache, null otherwise
     */
    public String get(String shortCode) {
        try {
            String longUrl = redisTemplate.opsForValue().get(KEY_PREFIX + shortCode);
            if (longUrl != null) {
                log.debug("Cache HIT for shortCode: {}", shortCode);
            } else {
                log.debug("Cache MISS for shortCode: {}", shortCode);
            }
            return longUrl;
        } catch (Exception e) {
            log.warn("Redis read failed for {}: {}", shortCode, e.getMessage());
            return null;  // Graceful degradation — fall through to DB
        }
    }

    /**
     * Put a URL mapping into the cache with the configured TTL.
     *
     * @param shortCode the short code
     * @param longUrl   the original URL
     */
    public void put(String shortCode, String longUrl) {
        try {
            redisTemplate.opsForValue().set(
                    KEY_PREFIX + shortCode,
                    longUrl,
                    ttlHours,
                    TimeUnit.HOURS);
            log.debug("Cached URL: {} → {}", shortCode, longUrl);
        } catch (Exception e) {
            log.warn("Redis write failed for {}: {}", shortCode, e.getMessage());
            // Non-critical: next request will try again
        }
    }
}
