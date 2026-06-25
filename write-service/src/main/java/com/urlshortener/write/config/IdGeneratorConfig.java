package com.urlshortener.write.config;

import com.urlshortener.common.id.SnowflakeIdGenerator;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class IdGeneratorConfig {

    @Bean
    public SnowflakeIdGenerator snowflakeIdGenerator(@Value("${shortener.worker-id}") long workerId) {
        return new SnowflakeIdGenerator(workerId);
    }
}
