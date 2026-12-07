package com.nami.sushi;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import com.nami.sushi.core.repository.CategoryRepository;
import com.nami.sushi.core.service.ProductService;
import com.nami.sushi.web.dto.request.AddCartItemRequest;
import com.nami.sushi.web.dto.request.CategoryRequest;
import com.nami.sushi.web.dto.request.ProductRequest;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.TestContextManager;
import org.springframework.test.context.web.WebAppConfiguration;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class PostgresCheckoutIT {

    private static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:16-alpine");

    // Bootstrap Boot's test context without SpringExtension, which requires JUnit Jupiter 6.
    @SpringBootTest(classes = SushiApplication.class)
    @WebAppConfiguration
    static class ApplicationFixture {

        @DynamicPropertySource
        static void properties(DynamicPropertyRegistry registry) {
            byte[] key = new byte[32];
            new SecureRandom().nextBytes(key);
            String secret = Base64.getEncoder().encodeToString(key);
            registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
            registry.add("spring.datasource.username", POSTGRES::getUsername);
            registry.add("spring.datasource.password", POSTGRES::getPassword);
            registry.add("app.jwt.secret", () -> secret);
        }
    }

    private WebApplicationContext context;
    private JdbcTemplate jdbc;
    private MockMvc mockMvc;
    private ObjectMapper objectMapper;
    private ProductService productService;
    private CategoryRepository categoryRepository;

    @BeforeAll
    void startApplication() {
        POSTGRES.start();
        var manager = new TestContextManager(ApplicationFixture.class);
        context = (WebApplicationContext) manager.getTestContext().getApplicationContext();
        jdbc = context.getBean(JdbcTemplate.class);
        assertEquals("PostgreSQL", jdbc.queryForObject("select split_part(version(), ' ', 1)", String.class));
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .addFilters(context.getBean("springSecurityFilterChain", Filter.class))
                .build();
        objectMapper = context.getBean(ObjectMapper.class);
        productService = context.getBean(ProductService.class);
        categoryRepository = context.getBean(CategoryRepository.class);
    }

    @AfterAll
    void stopApplication() {
        try {
            if (context instanceof ConfigurableApplicationContext applicationContext) {
                applicationContext.close();
            }
        } finally {
            POSTGRES.stop();
        }
    }

    @Test
    void checkoutEnforcesOwnershipAndRetainsSnapshots() throws Exception {
        String customer = registerAndLogin();
        String otherCustomer = registerAndLogin();
        Long categoryId = categoryRepository.findAllByOrderByNameAsc().getFirst().getId();
        Long productId = productService.createProduct(productRequest(categoryId, "10.20")).id();
        long addressId = body(mockMvc.perform(post("/api/v1/addresses")
                .header("Authorization", customer)
                .contentType("application/json")
                .content("""
                        {"city":"Minsk","street":"Central","building":"12"}
                        """)).andExpect(status().isCreated())).get("id").asLong();

        mockMvc.perform(post("/api/v1/cart/items").header("Authorization", customer)
                        .contentType("application/json")
                        .content("""
                                {"productId":%d,"quantity":3}
                                """.formatted(productId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").isNumber())
                .andExpect(jsonPath("$.total").value(30.60));

        mockMvc.perform(post("/api/v1/orders").header("Authorization", otherCustomer)
                        .contentType("application/json").content("{\"addressId\":" + addressId + "}"))
                .andExpect(status().isNotFound());

        productService.updateProduct(productId, new ProductRequest("Roll", "Salmon", new BigDecimal("10.20"),
                200, "https://example.org/roll.jpg", categoryId, false));
        mockMvc.perform(post("/api/v1/orders").header("Authorization", customer)
                        .contentType("application/json").content("{\"addressId\":" + addressId + "}"))
                .andExpect(status().isConflict());
        mockMvc.perform(get("/api/v1/cart").header("Authorization", customer))
                .andExpect(jsonPath("$.items.length()").value(1));
        productService.updateProduct(productId, productRequest(categoryId, "10.20"));

        long orderId = body(mockMvc.perform(post("/api/v1/orders").header("Authorization", customer)
                        .contentType("application/json").content("{\"addressId\":" + addressId + "}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.total").value(30.60))).get("id").asLong();

        mockMvc.perform(get("/api/v1/cart").header("Authorization", customer))
                .andExpect(status().isOk()).andExpect(jsonPath("$.items").isEmpty());
        mockMvc.perform(get("/api/v1/orders/{id}", orderId).header("Authorization", otherCustomer))
                .andExpect(status().isNotFound());

        assertEquals(1, jdbc.queryForObject("select count(*) from order_items where order_id = ?", Integer.class, orderId));
        assertEquals(new BigDecimal("10.20"), jdbc.queryForObject(
                "select unit_price from order_items where order_id = ?", BigDecimal.class, orderId));
        productService.updateProduct(productId, productRequest(categoryId, "99.00"));
        mockMvc.perform(delete("/api/v1/addresses/{id}", addressId).header("Authorization", customer))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/v1/orders/{id}", orderId).header("Authorization", customer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].unitPrice").value(10.20))
                .andExpect(jsonPath("$.address.street").value("Central"));
    }

    @Test
    void startupCreatesTablesAndSeedsCategories() throws Exception {
        assertEquals(List.of("addresses", "cart_items", "carts", "categories", "order_items", "orders",
                "products", "reviews", "users"), jdbc.queryForList("""
                SELECT table_name FROM information_schema.tables
                WHERE table_schema = current_schema() AND table_type = 'BASE TABLE'
                ORDER BY table_name
                """, String.class));
        mockMvc.perform(get("/api/v1/categories")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.name == 'Роллы')].id").isNotEmpty());
    }

    @Test
    void protectsRoutesAndValidatesCredentialsAndProfile() throws Exception {
        mockMvc.perform(get("/api/v1/users/me")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/users/me").header("Authorization", "Basic invalid"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/users/me").header("Authorization", "Bearer invalid"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/v1/auth/login").contentType("application/json")
                        .content("{\"usernameOrEmail\":\"absent\",\"password\":\"wrong-password\"}"))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.message").value("Invalid credentials"));
        mockMvc.perform(post("/api/v1/auth/register").contentType("application/json").content("{}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").isNotEmpty());
        mockMvc.perform(post("/api/v1/auth/register").contentType("application/json").content("{"))
                .andExpect(status().isBadRequest());
        String customer = registerAndLogin();
        mockMvc.perform(get("/api/v1/admin/orders").header("Authorization", customer))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/v1/users/me").header("Authorization", customer)
                        .contentType("application/json").content("{\"name\":\"New name\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.name").value("New name"));
        mockMvc.perform(get("/api/v1/users/me").header("Authorization", customer))
                .andExpect(status().isOk()).andExpect(jsonPath("$.name").value("New name"));
    }

    @Test
    void adminManagesCategoriesAndProducts() throws Exception {
        String admin = loginAsAdmin();
        String category = "Category " + UUID.randomUUID();
        long categoryId = body(mockMvc.perform(post("/api/v1/admin/categories").header("Authorization", admin)
                        .contentType("application/json").content(objectMapper.writeValueAsString(
                                new CategoryRequest(category))))
                .andExpect(status().isCreated())).get("id").asLong();
        mockMvc.perform(put("/api/v1/admin/categories/{id}", categoryId).header("Authorization", admin)
                        .contentType("application/json").content("{\"name\":\"Renamed " + category + "\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Renamed " + category));

        long productId = body(mockMvc.perform(post("/api/v1/admin/products").header("Authorization", admin)
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(productRequest(categoryId, "10.20"))))
                .andExpect(status().isCreated()).andExpect(header().exists("Location"))).get("id").asLong();
        mockMvc.perform(get("/api/v1/products").param("categoryId", Long.toString(categoryId)).param("name", "rOl"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.content[0].id").value(productId))
                .andExpect(jsonPath("$.totalElements").value(1));
        mockMvc.perform(put("/api/v1/admin/products/{id}", productId).header("Authorization", admin)
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(productRequest(categoryId, "15.50"))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.price").value(15.50));
        mockMvc.perform(get("/api/v1/products/{id}", productId))
                .andExpect(status().isOk()).andExpect(jsonPath("$.category.id").value(categoryId));
        mockMvc.perform(delete("/api/v1/admin/categories/{id}", categoryId).header("Authorization", admin))
                .andExpect(status().isConflict());
        mockMvc.perform(delete("/api/v1/admin/products/{id}", productId).header("Authorization", admin))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/v1/products/{id}", productId)).andExpect(status().isNotFound());

        long emptyId = body(mockMvc.perform(post("/api/v1/admin/categories").header("Authorization", admin)
                        .contentType("application/json").content("{\"name\":\"Empty " + UUID.randomUUID() + "\"}"))
                .andExpect(status().isCreated())).get("id").asLong();
        mockMvc.perform(delete("/api/v1/admin/categories/{id}", emptyId).header("Authorization", admin))
                .andExpect(status().isNoContent());
        mockMvc.perform(put("/api/v1/admin/categories/{id}", emptyId).header("Authorization", admin)
                        .contentType("application/json").content("{\"name\":\"Gone\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void protectsAddressesAndCartItemsAndSupportsUpdates() throws Exception {
        String owner = registerAndLogin();
        String other = registerAndLogin();
        long addressId = createAddress(owner);
        long itemId = addItem(owner, createProduct(), 1);

        mockMvc.perform(get("/api/v1/addresses/{id}", addressId).header("Authorization", other))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/v1/addresses/{id}", addressId).header("Authorization", other))
                .andExpect(status().isNotFound());
        mockMvc.perform(put("/api/v1/addresses/{id}", addressId).header("Authorization", owner)
                        .contentType("application/json").content("{\"city\":\"Minsk\",\"street\":\"New\",\"building\":\"7\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.street").value("New"));
        mockMvc.perform(get("/api/v1/addresses").header("Authorization", owner))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(addressId));
        mockMvc.perform(get("/api/v1/addresses/{id}", addressId).header("Authorization", owner))
                .andExpect(status().isOk()).andExpect(jsonPath("$.street").value("New"));

        mockMvc.perform(patch("/api/v1/cart/items/{id}", itemId).header("Authorization", other)
                        .contentType("application/json").content("{\"quantity\":2}"))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/v1/cart/items/{id}", itemId).header("Authorization", other))
                .andExpect(status().isNotFound());
        mockMvc.perform(patch("/api/v1/cart/items/{id}", itemId).header("Authorization", owner)
                        .contentType("application/json").content("{\"quantity\":2}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(20.40));
        mockMvc.perform(delete("/api/v1/cart/items/{id}", itemId).header("Authorization", owner))
                .andExpect(status().isNoContent());
        addItem(owner, createProduct(), 1);
        mockMvc.perform(delete("/api/v1/cart/items").header("Authorization", owner)).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/v1/cart").header("Authorization", owner)).andExpect(jsonPath("$.items").isEmpty());
    }

    @Test
    void persistsReviewsAndRejectsInvalidOrDuplicateRatings() throws Exception {
        String customer = registerAndLogin();
        long productId = createProduct();
        for (String rating : List.of("0", "6", "2.5")) {
            mockMvc.perform(post("/api/v1/products/{id}/reviews", productId).header("Authorization", customer)
                            .contentType("application/json").content("{\"rating\":" + rating + "}"))
                    .andExpect(status().isBadRequest());
        }
        for (int expected : List.of(201, 409)) {
            mockMvc.perform(post("/api/v1/products/{id}/reviews", productId).header("Authorization", customer)
                            .contentType("application/json").content("{\"rating\":5,\"comment\":\"Fresh\"}"))
                    .andExpect(status().is(expected));
        }
        mockMvc.perform(get("/api/v1/products/{id}/reviews", productId))
                .andExpect(status().isOk()).andExpect(jsonPath("$.content[0].rating").value(5))
                .andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    void listsOrdersAndChecksStatusTransitions() throws Exception {
        String customer = registerAndLogin();
        String other = registerAndLogin();
        String admin = loginAsAdmin();
        long addressId = createAddress(customer);
        long productId = createProduct();
        addItem(customer, productId, 1);
        long orderId = body(checkout(customer, addressId).andExpect(status().isCreated())).get("id").asLong();
        mockMvc.perform(get("/api/v1/orders").header("Authorization", customer))
                .andExpect(status().isOk()).andExpect(jsonPath("$.content[0].id").value(orderId));
        mockMvc.perform(get("/api/v1/admin/orders").header("Authorization", admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalElements").isNumber());
        mockMvc.perform(post("/api/v1/orders/{id}/cancel", orderId).header("Authorization", other))
                .andExpect(status().isNotFound());
        changeStatus(admin, orderId, "COMPLETED").andExpect(status().isConflict());
        for (String next : List.of("CONFIRMED", "PREPARING", "DELIVERING", "COMPLETED")) {
            changeStatus(admin, orderId, next).andExpect(status().isOk()).andExpect(jsonPath("$.status").value(next));
        }
        mockMvc.perform(get("/api/v1/admin/orders/{id}", orderId).header("Authorization", admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("COMPLETED"));
        mockMvc.perform(post("/api/v1/orders/{id}/cancel", orderId).header("Authorization", customer))
                .andExpect(status().isConflict());
        addItem(customer, productId, 1);
        long newOrder = body(checkout(customer, addressId).andExpect(status().isCreated())).get("id").asLong();
        mockMvc.perform(post("/api/v1/orders/{id}/cancel", newOrder).header("Authorization", customer))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CANCELLED"));
    }

    @Test
    void rollsBackInsertedOrderWhenCartDeletionFails() throws Exception {
        String customer = registerAndLogin();
        long addressId = createAddress(customer);
        long itemId = addItem(customer, createProduct(), 1);
        jdbc.execute("create table checkout_guard (item_id bigint references cart_items(id))");
        try {
            jdbc.update("insert into checkout_guard(item_id) values (?)", itemId);
            checkout(customer, addressId).andExpect(status().isConflict());
            mockMvc.perform(get("/api/v1/orders").header("Authorization", customer))
                    .andExpect(jsonPath("$.totalElements").value(0));
            mockMvc.perform(get("/api/v1/cart").header("Authorization", customer))
                    .andExpect(jsonPath("$.items[0].id").value(itemId));
        } finally {
            jdbc.execute("drop table checkout_guard");
        }
        checkout(customer, addressId).andExpect(status().isCreated());
    }

    @Test
    void simultaneousAddsAndCheckoutsPreserveOneItemAndOneOrder() throws Exception {
        String customer = registerAndLogin();
        long addressId = createAddress(customer);
        long productId = createProduct();

        List<Long> itemIds = concurrently(() -> addItem(customer, productId, 1));
        assertEquals(itemIds.getFirst(), itemIds.getLast());
        mockMvc.perform(get("/api/v1/cart").header("Authorization", customer))
                .andExpect(jsonPath("$.items.length()").value(1)).andExpect(jsonPath("$.items[0].quantity").value(2));
        assertEquals(List.of(201, 409), concurrently(() -> checkout(customer, addressId)
                .andReturn().getResponse().getStatus()).stream().sorted().toList());
        mockMvc.perform(get("/api/v1/orders").header("Authorization", customer))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].items.length()").value(1))
                .andExpect(jsonPath("$.content[0].items[0].quantity").value(2));
        mockMvc.perform(get("/api/v1/cart").header("Authorization", customer)).andExpect(jsonPath("$.items").isEmpty());
    }

    private <T> List<T> concurrently(Callable<T> operation) throws Exception {
        CyclicBarrier barrier = new CyclicBarrier(2);
        Callable<T> run = () -> {
            barrier.await(10, TimeUnit.SECONDS);
            return operation.call();
        };
        ExecutorService executor = Executors.newFixedThreadPool(2);
        try {
            var first = executor.submit(run);
            var second = executor.submit(run);
            return List.of(first.get(20, TimeUnit.SECONDS), second.get(20, TimeUnit.SECONDS));
        } finally {
            executor.shutdownNow();
        }
    }

    private long createProduct() {
        return productService.createProduct(productRequest(categoryRepository.findAllByOrderByNameAsc()
                .getFirst().getId(), "10.20")).id();
    }

    private long createAddress(String token) throws Exception {
        return body(mockMvc.perform(post("/api/v1/addresses").header("Authorization", token)
                        .contentType("application/json").content("{\"city\":\"Minsk\",\"street\":\"Central\",\"building\":\"12\"}"))
                .andExpect(status().isCreated())).get("id").asLong();
    }

    private long addItem(String token, long productId, int quantity) throws Exception {
        var request = new AddCartItemRequest(productId, quantity);
        return body(mockMvc.perform(post("/api/v1/cart/items").header("Authorization", token)
                        .contentType("application/json").content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())).at("/items/0/id").asLong();
    }

    private ResultActions checkout(String token, long addressId) throws Exception {
        return mockMvc.perform(post("/api/v1/orders").header("Authorization", token)
                .contentType("application/json").content("{\"addressId\":" + addressId + "}"));
    }

    private ResultActions changeStatus(String token, long orderId, String next) throws Exception {
        return mockMvc.perform(patch("/api/v1/admin/orders/{id}/status", orderId).header("Authorization", token)
                .contentType("application/json").content("{\"status\":\"" + next + "\"}"));
    }

    private String loginAsAdmin() throws Exception {
        String token = registerAndLogin();
        long id = body(mockMvc.perform(get("/api/v1/users/me").header("Authorization", token))
                .andExpect(status().isOk())).get("id").asLong();
        assertEquals(1, jdbc.update("update users set role = 'ROLE_ADMIN' where id = ?", id));
        return token;
    }

    private String registerAndLogin() throws Exception {
        String username = "test_" + UUID.randomUUID().toString().replace("-", "");
        String password = UUID.randomUUID().toString();
        mockMvc.perform(post("/api/v1/auth/register").contentType("application/json").content("""
                        {"username":"%s","email":"%s@example.org","password":"%s","name":"Anna"}
                        """.formatted(username, username, password)))
                .andExpect(status().isCreated());

        JsonNode response = body(mockMvc.perform(post("/api/v1/auth/login").contentType("application/json").content("""
                        {"usernameOrEmail":"%s","password":"%s"}
                        """.formatted(username, password)))
                .andExpect(status().isOk()));
        return "Bearer " + response.get("token").stringValue();
    }

    private ProductRequest productRequest(Long categoryId, String price) {
        return new ProductRequest("Roll", "Salmon", new BigDecimal(price), 200,
                "https://example.org/roll.jpg", categoryId, true);
    }

    private JsonNode body(ResultActions response) throws Exception {
        return objectMapper.readTree(response.andReturn().getResponse().getContentAsByteArray());
    }
}
