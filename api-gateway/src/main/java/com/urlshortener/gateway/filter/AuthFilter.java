package com.urlshortener.gateway.filter;

import com.urlshortener.proto.auth.AuthServiceGrpc;
import com.urlshortener.proto.auth.ValidateTokenRequest;
import com.urlshortener.proto.auth.ValidateTokenResponse;
import io.grpc.StatusRuntimeException;
import net.devh.boot.grpc.client.inject.GrpcClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.server.ServerRequest;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

import java.util.Optional;

/**
 * Authentication filter that validates JWT tokens via the Auth Service gRPC.
 * <p>
 * Extracts the Bearer token from the Authorization header,
 * calls Auth Service's ValidateToken RPC, and returns user info if valid.
 */
@Component
public class AuthFilter {

    private static final Logger log = LoggerFactory.getLogger(AuthFilter.class);

    @GrpcClient("auth-service")
    private AuthServiceGrpc.AuthServiceBlockingStub authStub;

    /**
     * Validate the JWT from the request's Authorization header.
     *
     * @return Mono<ValidateTokenResponse> with user info, or Mono.empty() if invalid/missing
     */
    public Mono<Optional<ValidateTokenResponse>> authenticate(ServerRequest request) {
        String authHeader = request.headers().firstHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return Mono.just(Optional.empty());
        }

        String token = authHeader.substring(7);

        return Mono.fromCallable(() -> {
            try {
                ValidateTokenResponse response = authStub.validateToken(
                        ValidateTokenRequest.newBuilder()
                                .setToken(token)
                                .build());
                if (response.getValid()) {
                    return Optional.of(response);
                }
                return Optional.<ValidateTokenResponse>empty();
            } catch (StatusRuntimeException e) {
                log.error("Auth service unavailable: {}", e.getStatus());
                return Optional.<ValidateTokenResponse>empty();
            }
        }).subscribeOn(Schedulers.boundedElastic());
    }
}
