package com.urlshortener.gateway.handler;

import com.urlshortener.gateway.filter.AuthFilter;
import com.urlshortener.gateway.filter.RateLimitFilter;
import com.urlshortener.proto.auth.ValidateTokenResponse;
import com.urlshortener.proto.urlread.*;
import com.urlshortener.proto.urlwrite.*;
import io.grpc.StatusRuntimeException;
import net.devh.boot.grpc.client.inject.GrpcClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.server.ServerRequest;
import org.springframework.web.reactive.function.server.ServerResponse;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

import java.net.URI;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * WebFlux handler for URL operations.
 * Translates REST requests → gRPC calls to Read/Write services → REST responses.
 */
@Component
public class UrlHandler {

    private static final Logger log = LoggerFactory.getLogger(UrlHandler.class);

    @GrpcClient("read-service")
    private UrlReadServiceGrpc.UrlReadServiceBlockingStub readStub;

    @GrpcClient("write-service")
    private UrlWriteServiceGrpc.UrlWriteServiceBlockingStub writeStub;

    private final AuthFilter authFilter;
    private final RateLimitFilter rateLimitFilter;

    public UrlHandler(AuthFilter authFilter, RateLimitFilter rateLimitFilter) {
        this.authFilter = authFilter;
        this.rateLimitFilter = rateLimitFilter;
    }

    /**
     * GET /{shortCode} → 302 Redirect to long URL
     */
    public Mono<ServerResponse> redirect(ServerRequest request) {
        String shortCode = request.pathVariable("shortCode");

        // Skip system paths
        if (shortCode.equals("api") || shortCode.equals("health") || shortCode.equals("favicon.ico")) {
            return ServerResponse.notFound().build();
        }

        return rateLimitFilter.isAllowed(request, null)
                .flatMap(allowed -> {
                    if (!allowed) {
                        return ServerResponse.status(429)
                                .bodyValue(Map.of("error", "Too many requests"));
                    }

                    return Mono.fromCallable(() -> readStub.resolveUrl(
                                    ResolveUrlRequest.newBuilder()
                                            .setShortCode(shortCode)
                                            .build()))
                            .subscribeOn(Schedulers.boundedElastic())
                            .flatMap(response -> {
                                if (response.getFound()) {
                                    boolean isQr = request.queryParam("source").filter("qr" :: equals).isPresent()
                                            || request.queryParam("qr").isPresent();
                                    trackClickAsync(shortCode, isQr);
                                    return ServerResponse
                                            .temporaryRedirect(URI.create(response.getLongUrl()))
                                            .build();
                                }
                                return ServerResponse.notFound().build();
                            });
                })
                .onErrorResume(e -> handleError(e, "Redirect"));
    }

    /**
     * POST /api/v1/urls — Shorten a URL (authenticated)
     */
    public Mono<ServerResponse> shortenUrl(ServerRequest request) {
        return authFilter.authenticate(request)
                .flatMap(authOpt -> {
                    if (authOpt.isEmpty()) {
                        return ServerResponse.status(401)
                                .bodyValue(Map.of("error", "Authentication required"));
                    }
                    ValidateTokenResponse auth = authOpt.get();

                    return rateLimitFilter.isAllowed(request, auth.getUserId())
                            .flatMap(allowed -> {
                                if (!allowed) {
                                    return ServerResponse.status(429)
                                            .bodyValue(Map.of("error", "Too many requests"));
                                }

                                return request.bodyToMono(Map.class)
                                        .flatMap(body -> {
                                            String longUrl = (String) body.getOrDefault("url", "");
                                            String customCode = (String) body.getOrDefault("customCode", "");
                                            Number expiresInHours = (Number) body.getOrDefault("expiresInHours", 0);
                                            Number latitude = (Number) body.getOrDefault("latitude", 0.0);
                                            Number longitude = (Number) body.getOrDefault("longitude", 0.0);
                                            String platform = (String) body.getOrDefault("platform", "");

                                            return Mono.fromCallable(() -> writeStub.shortenUrl(
                                                            ShortenUrlRequest.newBuilder()
                                                                    .setLongUrl(longUrl)
                                                                    .setUserId(auth.getUserId())
                                                                    .setCustomCode(customCode != null ? customCode : "")
                                                                    .setExpiresInHours(expiresInHours != null ? expiresInHours.longValue() : 0)
                                                                    .setLatitude(latitude != null ? latitude.doubleValue() : 0.0)
                                                                    .setLongitude(longitude != null ? longitude.doubleValue() : 0.0)
                                                                    .setPlatform(platform != null ? platform : "")
                                                                    .build()))
                                                    .subscribeOn(Schedulers.boundedElastic())
                                                    .flatMap(response -> {
                                                        if (response.getSuccess()) {
                                                            return ServerResponse.status(201)
                                                                    .bodyValue(Map.of(
                                                                            "success", true,
                                                                            "shortCode", response.getShortCode(),
                                                                            "shortUrl", response.getShortUrl(),
                                                                            "message", response.getMessage()));
                                                        }
                                                        return ServerResponse.badRequest()
                                                                .bodyValue(Map.of(
                                                                        "success", false,
                                                                        "message", response.getMessage()));
                                                    });
                                        });
                            });
                })
                .onErrorResume(e -> handleError(e, "Shorten URL"));
    }

    /**
     * DELETE /api/v1/urls/{shortCode} — Delete a URL (authenticated, owner only)
     */
    public Mono<ServerResponse> deleteUrl(ServerRequest request) {
        String shortCode = request.pathVariable("shortCode");

        return authFilter.authenticate(request)
                .flatMap(authOpt -> {
                    if (authOpt.isEmpty()) {
                        return ServerResponse.status(401)
                                .bodyValue(Map.of("error", "Authentication required"));
                    }
                    ValidateTokenResponse auth = authOpt.get();

                    return Mono.fromCallable(() -> writeStub.deleteUrl(
                                    DeleteUrlRequest.newBuilder()
                                            .setShortCode(shortCode)
                                            .setUserId(auth.getUserId())
                                            .build()))
                            .subscribeOn(Schedulers.boundedElastic())
                            .flatMap(response -> {
                                if (response.getSuccess()) {
                                    return ServerResponse.ok()
                                            .bodyValue(Map.of(
                                                    "success", true,
                                                    "message", response.getMessage()));
                                }
                                return ServerResponse.badRequest()
                                        .bodyValue(Map.of(
                                                "success", false,
                                                "message", response.getMessage()));
                            });
                })
                .onErrorResume(e -> handleError(e, "Delete URL"));
    }

    /**
     * GET /api/v1/urls/mine — Get user's URLs (authenticated, paginated)
     */
    public Mono<ServerResponse> getUserUrls(ServerRequest request) {
        return authFilter.authenticate(request)
                .flatMap(authOpt -> {
                    if (authOpt.isEmpty()) {
                        return ServerResponse.status(401)
                                .bodyValue(Map.of("error", "Authentication required"));
                    }
                    ValidateTokenResponse auth = authOpt.get();

                    int page = request.queryParam("page").map(Integer::parseInt).orElse(0);
                    int size = request.queryParam("size").map(Integer::parseInt).orElse(20);

                    return Mono.fromCallable(() -> writeStub.getUserUrls(
                                    GetUserUrlsRequest.newBuilder()
                                            .setUserId(auth.getUserId())
                                            .setPage(page)
                                            .setSize(size)
                                            .build()))
                            .subscribeOn(Schedulers.boundedElastic())
                            .flatMap(response -> {
                                var urls = new ArrayList<Map<String, Object>>();
                                for (UrlItem item : response.getUrlsList()) {
                                    var urlMap = new LinkedHashMap<String, Object>();
                                    urlMap.put("shortCode", item.getShortCode());
                                    urlMap.put("shortUrl", item.getShortUrl());
                                    urlMap.put("longUrl", item.getLongUrl());
                                    urlMap.put("clickCount", item.getClickCount());
                                    urlMap.put("qrClickCount", item.getQrClickCount());
                                    urlMap.put("latitude", item.getLatitude());
                                    urlMap.put("longitude", item.getLongitude());
                                    urlMap.put("createdAt", item.getCreatedAt());
                                    if (!item.getExpiresAt().isEmpty()) {
                                        urlMap.put("expiresAt", item.getExpiresAt());
                                    }
                                    if (!item.getPlatform().isEmpty()) {
                                        urlMap.put("platform", item.getPlatform());
                                    }
                                    urls.add(urlMap);
                                }

                                return ServerResponse.ok()
                                        .bodyValue(Map.of(
                                                "urls", urls,
                                                "totalCount", response.getTotalCount(),
                                                "page", response.getPage(),
                                                "size", response.getSize()));
                            });
                })
                .onErrorResume(e -> handleError(e, "Get URLs"));
    }

    private Mono<ServerResponse> handleError(Throwable e, String operation) {
        if (e instanceof StatusRuntimeException sre) {
            log.error("{} failed - gRPC error: {}", operation, sre.getStatus());
            return ServerResponse.status(503)
                    .bodyValue(Map.of("error", "Service unavailable"));
        }
        log.error("{} failed: {}", operation, e.getMessage(), e);
        return ServerResponse.status(500)
                .bodyValue(Map.of("error", "Internal server error"));
     }

    private void trackClickAsync(String shortCode, boolean isQr) {
        Mono.fromRunnable(() -> {
            try {
                writeStub.trackClick(TrackClickRequest.newBuilder()
                        .setShortCode(shortCode)
                        .setIsQr(isQr)
                        .build());
            } catch (Exception e) {
                log.warn("Failed to track click for {}: {}", shortCode, e.getMessage());
            }
        })
        .subscribeOn(Schedulers.boundedElastic())
        .subscribe();
    }
}
