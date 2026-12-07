package com.nami.sushi.core.service;

import com.nami.sushi.core.entity.*;
import com.nami.sushi.core.exception.ApiException;
import com.nami.sushi.core.repository.OrderRepository;
import com.nami.sushi.core.repository.ProductRepository;
import com.nami.sushi.web.dto.request.CreateOrderRequest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CartService cartService;

    @Mock
    private AddressService addressService;

    @Mock
    private UserService userService;

    @InjectMocks
    private OrderService orderService;

    @Test
    void createOrderSnapshotsPriceAndAddressAndClearsCart() {
        Product product = new Product();
        product.setId(5L);
        product.setName("Salmon roll");
        product.setPrice(new BigDecimal("7.25"));
        product.setAvailable(true);
        Cart cart = new Cart();
        CartItem item = new CartItem();
        item.setQuantity(3);
        item.setProduct(product);
        cart.getItems().add(item);
        Address address = new Address();
        address.setCity("Minsk");
        User user = new User();
        user.setId(1L);
        when(userService.getUserForUpdate(1L)).thenReturn(user);
        when(cartService.getCart(1L)).thenReturn(cart);
        when(addressService.getAddress(1L, 2L)).thenReturn(address);
        when(productRepository.findAllByIdForCheckout(List.of(5L))).thenReturn(List.of(product));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var result = orderService.createOrder(1L, new CreateOrderRequest(2L, "Doorbell"));

        assertTrue(cart.getItems().isEmpty());
        assertEquals(OrderStatus.CREATED, result.status());
        assertEquals(new BigDecimal("21.75"), result.total());
        assertEquals(new BigDecimal("7.25"), result.items().getFirst().unitPrice());
        assertEquals("Minsk", result.address().city());
        assertEquals("Doorbell", result.comment());
    }

    @Test
    void createOrderRejectsEmptyCart() {
        when(addressService.getAddress(1L, 2L)).thenReturn(new Address());
        when(cartService.getCart(1L)).thenReturn(new Cart());

        ApiException ex = assertThrows(ApiException.class,
                () -> orderService.createOrder(1L, new CreateOrderRequest(2L, null)));

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        verifyNoInteractions(orderRepository, productRepository);
    }

    @Test
    void cannotCancelPreparingOrder() {
        Order order = new Order();
        order.setStatus(OrderStatus.PREPARING);
        when(orderRepository.findByIdAndUserIdForUpdate(5L, 1L)).thenReturn(Optional.of(order));

        assertThrows(ApiException.class, () -> orderService.cancelOrder(1L, 5L));
        assertEquals(OrderStatus.PREPARING, order.getStatus());
    }

    @Test
    void adminCanConfirmButCannotSkipStatuses() {
        Order order = new Order();
        order.setUser(new User());
        when(orderRepository.findByIdForUpdate(5L)).thenReturn(Optional.of(order));

        assertThrows(ApiException.class, () -> orderService.updateStatus(5L, OrderStatus.DELIVERING));
        assertEquals(OrderStatus.CONFIRMED, orderService.updateStatus(5L, OrderStatus.CONFIRMED).status());
    }

    @ParameterizedTest
    @ValueSource(strings = {"MISSING", "UNAVAILABLE", "DELETED"})
    void rejectsMissingOrUnavailableProductWithoutMutatingCart(String reason) {
        Product product = new Product();
        product.setId(5L);
        product.setAvailable(!reason.equals("UNAVAILABLE"));
        product.setDeleted(reason.equals("DELETED"));
        Cart cart = new Cart();
        CartItem item = new CartItem();
        item.setProduct(product);
        cart.getItems().add(item);
        when(cartService.getCart(1L)).thenReturn(cart);
        when(addressService.getAddress(1L, 2L)).thenReturn(new Address());
        when(productRepository.findAllByIdForCheckout(List.of(5L)))
                .thenReturn(reason.equals("MISSING") ? List.of() : List.of(product));

        assertEquals(HttpStatus.CONFLICT, assertThrows(ApiException.class,
                () -> orderService.createOrder(1L, new CreateOrderRequest(2L, null))).getStatus());

        assertEquals(List.of(item), cart.getItems());
        verifyNoInteractions(orderRepository);
    }

    @Test
    void readsHistoryAndCancelsOwnedOrder() {
        User user = new User();
        user.setId(1L);
        Order order = new Order();
        order.setId(5L);
        order.setUser(user);
        order.setStatus(OrderStatus.CONFIRMED);
        var page = PageRequest.of(0, 10);
        when(orderRepository.findAllByUserId(1L, page)).thenReturn(new PageImpl<>(List.of(order), page, 1));
        when(orderRepository.findAll(page)).thenReturn(new PageImpl<>(List.of(order), page, 1));
        when(orderRepository.findByIdAndUserId(5L, 1L)).thenReturn(Optional.of(order));
        when(orderRepository.findByIdAndUserIdForUpdate(5L, 1L)).thenReturn(Optional.of(order));
        when(orderRepository.findById(5L)).thenReturn(Optional.of(order));

        assertEquals(5L, orderService.getOrders(1L, page).content().getFirst().id());
        assertEquals(1, orderService.getAllOrders(page).totalElements());
        assertEquals(orderService.getOrder(1L, 5L), orderService.getOrderForAdmin(5L));
        assertEquals(OrderStatus.CANCELLED, orderService.cancelOrder(1L, 5L).status());
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ApiException.class, () -> orderService.getOrder(2L, 5L)).getStatus());
    }
}
