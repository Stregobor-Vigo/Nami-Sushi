package com.nami.sushi.core.service;

import com.nami.sushi.core.entity.*;
import com.nami.sushi.core.exception.ApiException;
import com.nami.sushi.core.repository.OrderRepository;
import com.nami.sushi.core.repository.ProductRepository;
import com.nami.sushi.web.dto.request.CreateOrderRequest;
import com.nami.sushi.web.dto.response.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final CartService cartService;
    private final AddressService addressService;
    private final UserService userService;

    @Transactional
    public OrderResponseDto createOrder(Long userId, CreateOrderRequest request) {
        User user = userService.getUserForUpdate(userId);
        Address address = addressService.getAddress(userId, request.addressId());
        Cart cart = cartService.getCart(userId);
        if (cart.getItems().isEmpty()) {
            throw ApiException.conflict("Cart is empty");
        }

        List<Long> productIds = cart.getItems().stream().map(item -> item.getProduct().getId()).toList();
        Map<Long, Product> products = productRepository.findAllByIdForCheckout(productIds).stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));

        Order order = new Order();
        order.setUser(user);
        order.setCity(address.getCity());
        order.setStreet(address.getStreet());
        order.setBuilding(address.getBuilding());
        order.setApartment(address.getApartment());
        order.setComment(request.comment());

        for (CartItem cartItem : cart.getItems()) {
            Product product = products.get(cartItem.getProduct().getId());
            order.getItems().add(createOrderItem(order, cartItem, product));
        }
        order.setTotal(order.getItems().stream()
                .map(item -> item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add));

        Order savedOrder = orderRepository.save(order);
        cart.getItems().clear();
        return toResponseDto(savedOrder);
    }

    @Transactional(readOnly = true)
    public PageResponseDto<OrderResponseDto> getOrders(Long userId, Pageable pageable) {
        return PageResponseDto.from(orderRepository.findAllByUserId(userId, pageable).map(this::toResponseDto));
    }

    @Transactional(readOnly = true)
    public OrderResponseDto getOrder(Long userId, Long id) {
        return toResponseDto(orderRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Order")));
    }

    @Transactional
    public OrderResponseDto cancelOrder(Long userId, Long id) {
        Order order = orderRepository.findByIdAndUserIdForUpdate(id, userId)
                .orElseThrow(() -> ApiException.notFound("Order"));
        return changeStatus(order, OrderStatus.CANCELLED);
    }

    @Transactional(readOnly = true)
    public PageResponseDto<OrderResponseDto> getAllOrders(Pageable pageable) {
        return PageResponseDto.from(orderRepository.findAll(pageable).map(this::toResponseDto));
    }

    @Transactional(readOnly = true)
    public OrderResponseDto getOrderForAdmin(Long id) {
        return toResponseDto(orderRepository.findById(id).orElseThrow(() -> ApiException.notFound("Order")));
    }

    @Transactional
    public OrderResponseDto updateStatus(Long id, OrderStatus status) {
        Order order = orderRepository.findByIdForUpdate(id).orElseThrow(() -> ApiException.notFound("Order"));
        return changeStatus(order, status);
    }

    private OrderResponseDto changeStatus(Order order, OrderStatus status) {
        if (!order.getStatus().canTransitionTo(status)) {
            throw ApiException.conflict("Invalid order status transition");
        }
        order.setStatus(status);
        return toResponseDto(order);
    }

    private OrderItem createOrderItem(Order order, CartItem cartItem, Product product) {
        if (product == null || !product.isAvailable() || product.isDeleted()) {
            throw ApiException.conflict("Cart contains unavailable products");
        }

        OrderItem item = new OrderItem();
        item.setOrder(order);
        item.setProduct(product);
        item.setProductName(product.getName());
        item.setUnitPrice(product.getPrice());
        item.setQuantity(cartItem.getQuantity());
        return item;
    }

    private OrderResponseDto toResponseDto(Order order) {
        List<OrderItemResponseDto> items = order.getItems().stream()
                .map(item -> new OrderItemResponseDto(
                        item.getProduct().getId(), item.getProductName(), item.getUnitPrice(), item.getQuantity()))
                .toList();
        DeliveryAddressDto address = new DeliveryAddressDto(
                order.getCity(), order.getStreet(), order.getBuilding(), order.getApartment()
        );
        return new OrderResponseDto(
                order.getId(), order.getUser().getId(), order.getStatus(), order.getCreatedAt(),
                address, order.getComment(), items, order.getTotal()
        );
    }
}
