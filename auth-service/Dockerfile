# Runtime-only Dockerfile for Auth Service
# Pre-requisite: build the JAR locally with `mvn clean package -DskipTests`
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

COPY auth-service/target/*.jar app.jar

EXPOSE 9091

ENTRYPOINT ["java", "-jar", "app.jar"]
