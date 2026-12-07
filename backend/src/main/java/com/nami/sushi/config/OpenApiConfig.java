package com.nami.sushi.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.Operation;
import io.swagger.v3.oas.models.PathItem;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;
import java.util.function.Function;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI sushiOpenApi() {
        String scheme = "bearerAuth";
        return new OpenAPI()
                .info(new Info().title("Sushi API").version("v1"))
                .components(new Components().addSecuritySchemes(scheme,
                        new SecurityScheme().type(SecurityScheme.Type.HTTP).scheme("bearer").bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList(scheme));
    }

    @Bean
    public OpenApiCustomizer publicOperations() {
        return api -> {
            allowAnonymous(api, "/api/v1/auth/register", PathItem::getPost);
            allowAnonymous(api, "/api/v1/auth/login", PathItem::getPost);
            allowAnonymous(api, "/api/v1/categories", PathItem::getGet);
            allowAnonymous(api, "/api/v1/products", PathItem::getGet);
            allowAnonymous(api, "/api/v1/products/{id}", PathItem::getGet);
            allowAnonymous(api, "/api/v1/products/{productId}/reviews", PathItem::getGet);
        };
    }

    private void allowAnonymous(OpenAPI api, String path, Function<PathItem, Operation> method) {
        PathItem item = api.getPaths().get(path);
        if (item != null) {
            Operation operation = method.apply(item);
            if (operation != null) {
                operation.setSecurity(List.of());
            }
        }
    }
}
