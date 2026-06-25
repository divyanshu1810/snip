# Runtime-only Dockerfile for Read Service
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

COPY read-service/target/*.jar app.jar

EXPOSE 9092

ENTRYPOINT ["java", "-jar", "app.jar"]
