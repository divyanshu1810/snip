# Runtime-only Dockerfile for Write Service
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

COPY write-service/target/*.jar app.jar

EXPOSE 9093

ENTRYPOINT ["java", "-jar", "app.jar"]
