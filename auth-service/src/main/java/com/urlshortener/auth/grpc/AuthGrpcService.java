package com.urlshortener.auth.grpc;

import com.urlshortener.auth.entity.User;
import com.urlshortener.auth.repository.UserRepository;
import com.urlshortener.auth.security.JwtUtil;
import com.urlshortener.proto.auth.*;
import io.grpc.stub.StreamObserver;
import io.jsonwebtoken.Claims;
import net.devh.boot.grpc.server.service.GrpcService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

/**
 * gRPC service implementation for authentication operations.
 */
@GrpcService
public class AuthGrpcService extends AuthServiceGrpc.AuthServiceImplBase {

    private static final Logger log = LoggerFactory.getLogger(AuthGrpcService.class);

    private final UserRepository userRepository;
    private final JwtUtil jwtUtil;
    private final BCryptPasswordEncoder passwordEncoder;

    public AuthGrpcService(UserRepository userRepository, JwtUtil jwtUtil) {
        this.userRepository = userRepository;
        this.jwtUtil = jwtUtil;
        this.passwordEncoder = new BCryptPasswordEncoder(12);
    }

    @Override
    public void register(RegisterRequest request, StreamObserver<RegisterResponse> responseObserver) {
        log.info("Register request for email: {}", request.getEmail());

        // Validate input
        if (request.getEmail().isBlank() || request.getPassword().isBlank()) {
            responseObserver.onNext(RegisterResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("Email and password are required")
                    .build());
            responseObserver.onCompleted();
            return;
        }

        if (request.getPassword().length() < 8) {
            responseObserver.onNext(RegisterResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("Password must be at least 8 characters")
                    .build());
            responseObserver.onCompleted();
            return;
        }

        // Check if email already exists
        if (userRepository.existsByEmail(request.getEmail())) {
            responseObserver.onNext(RegisterResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("Email already registered")
                    .build());
            responseObserver.onCompleted();
            return;
        }

        // Create user
        User user = new User();
        user.setEmail(request.getEmail().toLowerCase().trim());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setName(request.getName());

        User savedUser = userRepository.save(user);

        log.info("User registered successfully: {}", savedUser.getId());

        responseObserver.onNext(RegisterResponse.newBuilder()
                .setSuccess(true)
                .setMessage("User registered successfully")
                .setUserId(savedUser.getId().toString())
                .build());
        responseObserver.onCompleted();
    }

    @Override
    public void login(LoginRequest request, StreamObserver<LoginResponse> responseObserver) {
        log.info("Login request for email: {}", request.getEmail());

        // Find user by email
        var userOpt = userRepository.findByEmail(request.getEmail().toLowerCase().trim());
        if (userOpt.isEmpty()) {
            responseObserver.onNext(LoginResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("Invalid email or password")
                    .build());
            responseObserver.onCompleted();
            return;
        }

        User user = userOpt.get();

        // Verify password
        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            responseObserver.onNext(LoginResponse.newBuilder()
                    .setSuccess(false)
                    .setMessage("Invalid email or password")
                    .build());
            responseObserver.onCompleted();
            return;
        }

        // Generate tokens
        String accessToken = jwtUtil.generateAccessToken(user.getId(), user.getEmail(), user.getName());
        String refreshToken = jwtUtil.generateRefreshToken(user.getId(), user.getEmail(), user.getName());

        log.info("Login successful for user: {}", user.getId());

        responseObserver.onNext(LoginResponse.newBuilder()
                .setSuccess(true)
                .setMessage("Login successful")
                .setAccessToken(accessToken)
                .setRefreshToken(refreshToken)
                .setExpiresIn(jwtUtil.getAccessTokenExpiry())
                .build());
        responseObserver.onCompleted();
    }

    @Override
    public void validateToken(ValidateTokenRequest request, StreamObserver<ValidateTokenResponse> responseObserver) {
        Claims claims = jwtUtil.validateToken(request.getToken());

        if (claims == null) {
            responseObserver.onNext(ValidateTokenResponse.newBuilder()
                    .setValid(false)
                    .build());
            responseObserver.onCompleted();
            return;
        }

        responseObserver.onNext(ValidateTokenResponse.newBuilder()
                .setValid(true)
                .setUserId(jwtUtil.getUserId(claims))
                .setEmail(jwtUtil.getEmail(claims))
                .setName(jwtUtil.getName(claims) != null ? jwtUtil.getName(claims) : "")
                .build());
        responseObserver.onCompleted();
    }
}
