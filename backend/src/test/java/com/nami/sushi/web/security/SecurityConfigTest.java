package com.nami.sushi.web.security;

import com.nami.sushi.core.entity.Role;
import com.nami.sushi.core.entity.User;
import com.nami.sushi.core.service.CategoryService;
import com.nami.sushi.core.service.OrderService;
import com.nami.sushi.core.service.ProductService;
import com.nami.sushi.web.controller.AdminController;
import io.jsonwebtoken.MalformedJwtException;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockServletContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.support.AnnotationConfigWebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;
import tools.jackson.databind.json.JsonMapper;

import java.util.Optional;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class SecurityConfigTest {

    private AnnotationConfigWebApplicationContext context;
    private MockMvc mockMvc;
    private OrderService orderService;
    private JwtTokenProvider tokenProvider;
    private CustomUserDetailsService userDetailsService;

    @BeforeEach
    void setUp() {
        context = new AnnotationConfigWebApplicationContext();
        context.setServletContext(new MockServletContext());
        context.register(WebConfig.class);
        context.refresh();
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .addFilters(context.getBean("springSecurityFilterChain", Filter.class))
                .build();
        orderService = context.getBean(OrderService.class);
        tokenProvider = context.getBean(JwtTokenProvider.class);
        userDetailsService = context.getBean(CustomUserDetailsService.class);
    }

    @AfterEach
    void closeContext() {
        context.close();
    }

    @Test
    void anonymousCallerGetsUnauthorized() throws Exception {
        mockMvc.perform(get("/api/v1/admin/orders/10"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("WWW-Authenticate", "Bearer"));
        verifyNoInteractions(orderService);
    }

    @Test
    void regularUserGetsForbidden() throws Exception {
        authenticate(Role.ROLE_USER);
        mockMvc.perform(get("/api/v1/admin/orders/10").header("Authorization", "Bearer token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
        verifyNoInteractions(orderService);
    }

    @Test
    void administratorCanReadOrder() throws Exception {
        authenticate(Role.ROLE_ADMIN);
        mockMvc.perform(get("/api/v1/admin/orders/10").header("Authorization", "Bearer token"))
                .andExpect(status().isOk());
        verify(orderService).getOrderForAdmin(10L);
    }

    @Test
    void malformedTokenNeverLoadsUserOrCallsController() throws Exception {
        when(tokenProvider.getUserIdFromToken("invalid")).thenThrow(new MalformedJwtException("Invalid token"));

        mockMvc.perform(get("/api/v1/admin/orders/10").header("Authorization", "Bearer invalid"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(userDetailsService, orderService);
    }

    @Test
    void validTokenForDeletedUserCannotAccessAdminRoute() throws Exception {
        when(tokenProvider.getUserIdFromToken("token")).thenReturn(1L);
        when(userDetailsService.findById(1L)).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/v1/admin/orders/10").header("Authorization", "Bearer token"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(orderService);
    }

    private void authenticate(Role role) {
        User user = new User();
        user.setId(1L);
        user.setUsername("user");
        user.setPassword("encoded");
        user.setRole(role);
        when(tokenProvider.getUserIdFromToken("token")).thenReturn(user.getId());
        when(userDetailsService.findById(user.getId())).thenReturn(Optional.of(new UserPrincipal(user)));
    }

    @EnableWebMvc
    @Import({SecurityConfig.class, AdminController.class})
    static class WebConfig {

        @Bean
        ProductService productService() {
            return mock(ProductService.class);
        }

        @Bean
        CategoryService categoryService() {
            return mock(CategoryService.class);
        }

        @Bean
        OrderService orderService() {
            return mock(OrderService.class);
        }

        @Bean
        JwtTokenProvider tokenProvider() {
            return mock(JwtTokenProvider.class);
        }

        @Bean
        CustomUserDetailsService userDetailsService() {
            return mock(CustomUserDetailsService.class);
        }

        @Bean
        JsonMapper jsonMapper() {
            return JsonMapper.builder().build();
        }
    }
}
