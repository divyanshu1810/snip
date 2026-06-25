package com.urlshortener.read.grpc;

import com.urlshortener.proto.urlread.*;
import com.urlshortener.read.cache.UrlCacheService;
import com.urlshortener.read.entity.Url;
import com.urlshortener.read.repository.UrlRepository;
import io.grpc.stub.StreamObserver;
import net.devh.boot.grpc.server.service.GrpcService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.Instant;

/**
 * gRPC service for URL resolution (read/redirect path).
 * <p>
 * This is the HOT PATH — optimized for maximum throughput.
 * Uses a read-through Redis cache to avoid hitting PostgreSQL on every request.
 */
@GrpcService
public class UrlReadGrpcService extends UrlReadServiceGrpc.UrlReadServiceImplBase {

    private static final Logger log = LoggerFactory.getLogger(UrlReadGrpcService.class);

    private final UrlCacheService cacheService;
    private final UrlRepository urlRepository;

    public UrlReadGrpcService(UrlCacheService cacheService, UrlRepository urlRepository) {
        this.cacheService = cacheService;
        this.urlRepository = urlRepository;
    }

    @Override
    public void resolveUrl(ResolveUrlRequest request, StreamObserver<ResolveUrlResponse> responseObserver) {
        String shortCode = request.getShortCode();
        log.debug("Resolving shortCode: {}", shortCode);

        // Step 1: Check Redis cache
        String cachedUrl = cacheService.get(shortCode);
        if (cachedUrl != null) {
            responseObserver.onNext(ResolveUrlResponse.newBuilder()
                    .setFound(true)
                    .setLongUrl(cachedUrl)
                    .setShortCode(shortCode)
                    .build());
            responseObserver.onCompleted();
            return;
        }

        // Step 2: Cache miss — query PostgreSQL
        var urlOpt = urlRepository.findByShortCodeAndDeletedFalse(shortCode);
        if (urlOpt.isEmpty()) {
            log.debug("URL not found for shortCode: {}", shortCode);
            responseObserver.onNext(ResolveUrlResponse.newBuilder()
                    .setFound(false)
                    .build());
            responseObserver.onCompleted();
            return;
        }

        Url url = urlOpt.get();

        // Step 3: Check if expired
        if (url.getExpiresAt() != null && url.getExpiresAt().isBefore(Instant.now())) {
            log.debug("URL expired for shortCode: {}", shortCode);
            responseObserver.onNext(ResolveUrlResponse.newBuilder()
                    .setFound(false)
                    .build());
            responseObserver.onCompleted();
            return;
        }

        // Step 4: Populate cache for subsequent requests
        cacheService.put(shortCode, url.getLongUrl());

        log.debug("Resolved {} → {}", shortCode, url.getLongUrl());

        responseObserver.onNext(ResolveUrlResponse.newBuilder()
                .setFound(true)
                .setLongUrl(url.getLongUrl())
                .setShortCode(shortCode)
                .build());
        responseObserver.onCompleted();
    }
}
