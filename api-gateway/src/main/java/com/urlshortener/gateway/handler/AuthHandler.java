package com.urlshortener.gateway.handler;

import com.urlshortener.gateway.filter.RateLimitFilter;
import com.urlshortener.proto.auth.*;
import io.grpc.StatusRuntimeException;
import net.devh.boot.grpc.client.inject.GrpcClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.server.ServerRequest;
import org.springframework.web.reactive.function.server.ServerResponse;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

import java.util.Map;

/**
 * WebFlux handler for authentication endpoints.
 * Translates REST requests → gRPC calls to Auth Service → REST responses.
 */
@Component
public class AuthHandler {

    private static final Logger log = LoggerFactory.getLogger(AuthHandler.class);

    @GrpcClient("auth-service")
    private AuthServiceGrpc.AuthServiceBlockingStub authStub;

    private final RateLimitFilter rateLimitFilter;

    public AuthHandler(RateLimitFilter rateLimitFilter) {
        this.rateLimitFilter = rateLimitFilter;
    }

    /**
     * POST /api/v1/auth/register
     */
    public Mono<ServerResponse> register(ServerRequest request) {
        return rateLimitFilter.isAllowed(request, null)
                .flatMap(allowed -> {
                    if (!allowed) {
                        return ServerResponse.status(429)
                                .bodyValue(Map.of("error", "Too many requests"));
                    }

                    return request.bodyToMono(Map.class)
                            .flatMap(body -> {
                                String email = (String) body.getOrDefault("email", "");
                                String password = (String) body.getOrDefault("password", "");
                                String name = (String) body.getOrDefault("name", "");

                                return Mono.fromCallable(() -> authStub.register(
                                                RegisterRequest.newBuilder()
                                                        .setEmail(email)
                                                        .setPassword(password)
                                                        .setName(name)
                                                        .build()))
                                        .subscribeOn(Schedulers.boundedElastic())
                                        .flatMap(response -> {
                                            if (response.getSuccess()) {
                                                return ServerResponse.status(201)
                                                        .bodyValue(Map.of(
                                                                "success", true,
                                                                "message", response.getMessage(),
                                                                "userId", response.getUserId()));
                                            }
                                            return ServerResponse.badRequest()
                                                    .bodyValue(Map.of(
                                                            "success", false,
                                                            "message", response.getMessage()));
                                        });
                            });
                })
                .onErrorResume(e -> handleError(e, "Registration"));
    }

    /**
     * POST /api/v1/auth/login
     */
    public Mono<ServerResponse> login(ServerRequest request) {
        return rateLimitFilter.isAllowed(request, null)
                .flatMap(allowed -> {
                    if (!allowed) {
                        return ServerResponse.status(429)
                                .bodyValue(Map.of("error", "Too many requests"));
                    }

                    return request.bodyToMono(Map.class)
                            .flatMap(body -> {
                                String email = (String) body.getOrDefault("email", "");
                                String password = (String) body.getOrDefault("password", "");

                                return Mono.fromCallable(() -> authStub.login(
                                                LoginRequest.newBuilder()
                                                        .setEmail(email)
                                                        .setPassword(password)
                                                        .build()))
                                        .subscribeOn(Schedulers.boundedElastic())
                                        .flatMap(response -> {
                                            if (response.getSuccess()) {
                                                return ServerResponse.ok()
                                                        .bodyValue(Map.of(
                                                                "success", true,
                                                                "accessToken", response.getAccessToken(),
                                                                "refreshToken", response.getRefreshToken(),
                                                                "expiresIn", response.getExpiresIn()));
                                            }
                                            return ServerResponse.status(401)
                                                    .bodyValue(Map.of(
                                                            "success", false,
                                                            "message", response.getMessage()));
                                        });
                            });
                })
                .onErrorResume(e -> handleError(e, "Login"));
    }

    private Mono<ServerResponse> handleError(Throwable e, String operation) {
        if (e instanceof StatusRuntimeException sre) {
            log.error("{} failed - gRPC error: {}", operation, sre.getStatus());
            return ServerResponse.status(503)
                    .bodyValue(Map.of("error", "Auth service unavailable"));
        }
        log.error("{} failed: {}", operation, e.getMessage(), e);
        return ServerResponse.status(500)
                .bodyValue(Map.of("error", "Internal server error"));
    }
}
