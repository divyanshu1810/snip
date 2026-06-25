package com.urlshortener.write.grpc;

import com.urlshortener.common.codec.Base62;
import com.urlshortener.common.id.SnowflakeIdGenerator;
import com.urlshortener.proto.urlwrite.*;
import com.urlshortener.write.entity.Url;
import com.urlshortener.write.repository.UrlRepository;
import io.grpc.stub.StreamObserver;
import net.devh.boot.grpc.server.service.GrpcService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.redis.core.StringRedisTemplate;

import java.net.MalformedURLException;
import java.net.URL;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.concurrent.TimeUnit;

/**
 * gRPC service for URL shortening operations (write path).
 */
@GrpcService
public class UrlWriteGrpcService extends UrlWriteServiceGrpc.UrlWriteServiceImplBase {

    private static final Logger log = LoggerFactory.getLogger(UrlWriteGrpcService.class);
    private static final String CACHE_KEY_PREFIX = "url:";

    private final UrlRepository urlRepository;
    private final SnowflakeIdGenerator idGenerator;
    private final StringRedisTemplate redisTemplate;
    private final String baseUrl;
    private final long cacheTtlHours;

    public UrlWriteGrpcService(
            UrlRepository urlRepository,
            SnowflakeIdGenerator idGenerator,
            StringRedisTemplate redisTemplate,
            @Value("${shortener.base-url}") String baseUrl,
            @Value("${shortener.cache-ttl-hours}") long cacheTtlHours) {
        this.urlRepository = urlRepository;
        this.idGenerator = idGenerator;
        this.redisTemplate = redisTemplate;
        this.baseUrl = baseUrl;
        this.cacheTtlHours = cacheTtlHours;
    }

    @Override
    public void shortenUrl(ShortenUrlRequest request, StreamObserver<ShortenUrlResponse> responseObserver) {
        log.info("Shorten URL request from user: {}", request.getUserId());

        // Validate URL
        if (!isValidUrl(request.getLongUrl())) {
            responseObserver.onNext(ShortenUrlResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("Invalid URL format")
                    .build());
            responseObserver.onCompleted();
            return;
        }

        String shortCode;

        // Handle custom short code
        if (!request.getCustomCode().isBlank()) {
            shortCode = request.getCustomCode().trim();
            if (shortCode.length() < 3 || shortCode.length() > 20) {
                responseObserver.onNext(ShortenUrlResponse.newBuilder()
                        .setSuccess(false)
                        .setMessage("Custom code must be 3-20 characters")
                        .build());
                responseObserver.onCompleted();
                return;
            }
            if (!shortCode.matches("^[a-zA-Z0-9_-]+$")) {
                responseObserver.onNext(ShortenUrlResponse.newBuilder()
                        .setSuccess(false)
                        .setMessage("Custom code can only contain alphanumeric characters, hyphens, and underscores")
                        .build());
                responseObserver.onCompleted();
                return;
            }
            if (urlRepository.existsByShortCode(shortCode)) {
                responseObserver.onNext(ShortenUrlResponse.newBuilder()
                        .setSuccess(false)
                        .setMessage("Custom code already taken")
                        .build());
                responseObserver.onCompleted();
                return;
            }
        } else {
            // Generate Snowflake ID → Base62 short code
            long snowflakeId = idGenerator.nextId();
            shortCode = Base62.encode(snowflakeId);
        }

        // Create URL entity
        Url url = new Url();
        url.setId(idGenerator.nextId());
        url.setShortCode(shortCode);
        url.setLongUrl(request.getLongUrl());
        url.setLatitude(request.getLatitude());
        url.setLongitude(request.getLongitude());
        url.setPlatform(request.getPlatform().isBlank() ? null : request.getPlatform());
        if (request.getUserId() != null && !request.getUserId().isBlank()) {
            url.setUserId(java.util.UUID.fromString(request.getUserId()));
        }

        // Set expiry if specified
        if (request.getExpiresInHours() > 0) {
            url.setExpiresAt(Instant.now().plus(request.getExpiresInHours(), ChronoUnit.HOURS));
        }

        urlRepository.save(url);

        // Warm the Redis cache
        try {
            redisTemplate.opsForValue().set(
                    CACHE_KEY_PREFIX + shortCode,
                    request.getLongUrl(),
                    cacheTtlHours,
                    TimeUnit.HOURS);
        } catch (Exception e) {
            log.warn("Failed to warm Redis cache for {}: {}", shortCode, e.getMessage());
            // Non-critical: read service will populate on first access
        }

        String shortUrl = baseUrl + "/" + shortCode;
        log.info("URL shortened: {} → {}", shortCode, shortUrl);

        responseObserver.onNext(ShortenUrlResponse.newBuilder()
                .setSuccess(true)
                .setMessage("URL shortened successfully")
                .setShortCode(shortCode)
                .setShortUrl(shortUrl)
                .build());
        responseObserver.onCompleted();
    }

    @Override
    public void deleteUrl(DeleteUrlRequest request, StreamObserver<DeleteUrlResponse> responseObserver) {
        log.info("Delete URL request: {} by user: {}", request.getShortCode(), request.getUserId());

        var urlOpt = urlRepository.findByShortCodeAndDeletedFalse(request.getShortCode());
        if (urlOpt.isEmpty()) {
            responseObserver.onNext(DeleteUrlResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("URL not found")
                    .build());
            responseObserver.onCompleted();
            return;
        }

        Url url = urlOpt.get();

        // Authorization check: only the owner can delete
        if (url.getUserId() == null || !url.getUserId().toString().equals(request.getUserId())) {
            responseObserver.onNext(DeleteUrlResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("Not authorized to delete this URL")
                    .build());
            responseObserver.onCompleted();
            return;
        }

        // Soft delete
        url.setDeleted(true);
        urlRepository.save(url);

        // Invalidate cache
        try {
            redisTemplate.delete(CACHE_KEY_PREFIX + request.getShortCode());
        } catch (Exception e) {
            log.warn("Failed to invalidate cache for {}: {}", request.getShortCode(), e.getMessage());
        }

        log.info("URL deleted: {}", request.getShortCode());

        responseObserver.onNext(DeleteUrlResponse.newBuilder()
                .setSuccess(true)
                .setMessage("URL deleted successfully")
                .build());
        responseObserver.onCompleted();
    }

    @Override
    public void getUserUrls(GetUserUrlsRequest request, StreamObserver<GetUserUrlsResponse> responseObserver) {
        int page = Math.max(0, request.getPage());
        int size = request.getSize() > 0 ? Math.min(request.getSize(), 100) : 20;

        Page<Url> urlPage = urlRepository.findByUserIdAndDeletedFalse(
                request.getUserId().isBlank() ? null : java.util.UUID.fromString(request.getUserId()),
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));

        var responseBuilder = GetUserUrlsResponse.newBuilder()
                .setTotalCount((int) urlPage.getTotalElements())
                .setPage(page)
                .setSize(size);

        for (Url url : urlPage.getContent()) {
            responseBuilder.addUrls(UrlItem.newBuilder()
                    .setShortCode(url.getShortCode())
                    .setShortUrl(baseUrl + "/" + url.getShortCode())
                    .setLongUrl(url.getLongUrl())
                    .setClickCount(url.getClickCount())
                    .setCreatedAt(url.getCreatedAt().toString())
                    .setExpiresAt(url.getExpiresAt() != null ? url.getExpiresAt().toString() : "")
                    .setQrClickCount(url.getQrClickCount())
                    .setLatitude(url.getLatitude() != null ? url.getLatitude() : 0.0)
                    .setLongitude(url.getLongitude() != null ? url.getLongitude() : 0.0)
                    .setPlatform(url.getPlatform() != null ? url.getPlatform() : "")
                    .build());
        }

        responseObserver.onNext(responseBuilder.build());
        responseObserver.onCompleted();
    }

    @Override
    public void trackClick(TrackClickRequest request, StreamObserver<TrackClickResponse> responseObserver) {
        String shortCode = request.getShortCode();
        boolean isQr = request.getIsQr();
        log.debug("Tracking click for shortCode: {}, isQr: {}", shortCode, isQr);

        int updated;
        if (isQr) {
            updated = urlRepository.incrementQrClickCount(shortCode);
        } else {
            updated = urlRepository.incrementClickCount(shortCode);
        }
        boolean success = updated > 0;

        responseObserver.onNext(TrackClickResponse.newBuilder()
                .setSuccess(success)
                .build());
        responseObserver.onCompleted();
    }

    private boolean isValidUrl(String url) {
        try {
            new URL(url);
            return url.startsWith("http://") || url.startsWith("https://");
        } catch (MalformedURLException e) {
            return false;
        }
    }
}
