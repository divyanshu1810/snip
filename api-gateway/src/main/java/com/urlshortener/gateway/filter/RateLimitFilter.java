package com.urlshortener.gateway.filter;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.ReactiveStringRedisTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.server.ServerRequest;
import reactor.core.publisher.Mono;

import java.time.Duration;

/**
 * Redis-backed sliding window rate limiter.
 * <p>
 * Uses Redis INCR + EXPIRE for a simple per-key counter per minute window.
 * Different limits for anonymous vs. authenticated users.
 */
@Component
public class RateLimitFilter {

    private static final Logger log = LoggerFactory.getLogger(RateLimitFilter.class);
    private static final String KEY_PREFIX = "rate:";

    private final ReactiveStringRedisTemplate redisTemplate;
    private final int anonymousLimit;
    private final int authenticatedLimit;

    public RateLimitFilter(
            ReactiveStringRedisTemplate redisTemplate,
            @Value("${rate-limit.anonymous.requests-per-minute}") int anonymousLimit,
            @Value("${rate-limit.authenticated.requests-per-minute}") int authenticatedLimit) {
        this.redisTemplate = redisTemplate;
        this.anonymousLimit = anonymousLimit;
        this.authenticatedLimit = authenticatedLimit;
    }

    /**
     * Check if the request is within rate limits.
     *
     * @param request the incoming request
     * @param userId  authenticated user ID, or null for anonymous
     * @return Mono<Boolean> true if allowed, false if rate limited
     */
    public Mono<Boolean> isAllowed(ServerRequest request, String userId) {
        String key;
        int limit;

        if (userId != null) {
            key = KEY_PREFIX + "user:" + userId;
            limit = authenticatedLimit;
        } else {
            String clientIp = request.remoteAddress()
                    .map(addr -> addr.getAddress().getHostAddress())
                    .orElse("unknown");
            key = KEY_PREFIX + "ip:" + clientIp;
            limit = anonymousLimit;
        }

        return redisTemplate.opsForValue()
                .increment(key)
                .flatMap(count -> {
                    if (count == 1) {
                        // First request in window — set expiry
                        return redisTemplate.expire(key, Duration.ofMinutes(1))
                                .thenReturn(true);
                    }
                    if (count <= limit) {
                        return Mono.just(true);
                    }
                    log.warn("Rate limit exceeded for key: {} (count: {})", key, count);
                    return Mono.just(false);
                })
                .onErrorReturn(true);  // Fail open if Redis is down
    }
}
