package com.nami.sushi.config;

import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

@Configuration(proxyBeanMethods = false)
class CategoryInitializer {

    @Bean
    ApplicationRunner seedCategories(JdbcTemplate jdbc) {
        return args -> jdbc.update("""
                INSERT INTO categories (name)
                SELECT name FROM (VALUES ('Суши'), ('Роллы'), ('Сеты')) AS defaults(name)
                WHERE NOT EXISTS (SELECT 1 FROM categories)
                ON CONFLICT (name) DO NOTHING
                """);
    }
}
