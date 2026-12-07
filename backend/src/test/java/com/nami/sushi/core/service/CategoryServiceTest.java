package com.nami.sushi.core.service;

import com.nami.sushi.core.entity.*;
import com.nami.sushi.core.exception.ApiException;
import com.nami.sushi.core.repository.*;
import com.nami.sushi.web.dto.request.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CategoryServiceTest {

    @Mock
    private CategoryRepository repository;

    @InjectMocks
    private CategoryService service;

    @Test
    void createsListsRenamesAndDeletesCategory() {
        when(repository.save(any(Category.class))).thenAnswer(invocation -> {
            Category category = invocation.getArgument(0);
            category.setId(4L);
            return category;
        });
        Category category = new Category();
        category.setId(4L);
        category.setName("Rolls");
        when(repository.findAllByOrderByNameAsc()).thenReturn(List.of(category));
        when(repository.findById(4L)).thenReturn(Optional.of(category));

        assertEquals("Rolls", service.createCategory(new CategoryRequest(" Rolls ")).name());
        assertEquals(4L, service.getCategories().getFirst().id());
        assertEquals("Sets", service.updateCategory(4L, new CategoryRequest(" Sets ")).name());
        service.deleteCategory(4L);

        assertEquals("Sets", category.getName());
        verify(repository).delete(category);
    }

    @Test
    void missingCategoryCannotBeDeleted() {
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ApiException.class,
                () -> service.deleteCategory(4L)).getStatus());
        verify(repository, never()).delete(any());
    }
}
