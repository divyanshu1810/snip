package com.urlshortener.gateway.config;

import com.urlshortener.gateway.handler.AuthHandler;
import com.urlshortener.gateway.handler.UrlHandler;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.reactive.function.server.RouterFunction;
import org.springframework.web.reactive.function.server.RouterFunctions;
import org.springframework.web.reactive.function.server.ServerResponse;

import static org.springframework.web.reactive.function.server.RequestPredicates.*;

/**
 * WebFlux router configuration — maps REST endpoints to handler functions.
 * This acts as the routing layer of the API Gateway.
 */
@Configuration
public class RouteConfig {

    @Bean
    public RouterFunction<ServerResponse> routes(AuthHandler authHandler, UrlHandler urlHandler) {
        return RouterFunctions
                // Auth routes (public — no auth required)
                .route(POST("/api/v1/auth/register"), authHandler::register)
                .andRoute(POST("/api/v1/auth/login"), authHandler::login)

                // URL management routes (authenticated)
                .andRoute(POST("/api/v1/urls"), urlHandler::shortenUrl)
                .andRoute(DELETE("/api/v1/urls/{shortCode}"), urlHandler::deleteUrl)
                .andRoute(GET("/api/v1/urls/mine"), urlHandler::getUserUrls)

                // URL redirect route (public — performance critical)
                .andRoute(GET("/{shortCode}"), urlHandler::redirect)

                // Health check
                .andRoute(GET("/health"), request ->
                        ServerResponse.ok().bodyValue("{\"status\":\"UP\"}"));
    }
}
