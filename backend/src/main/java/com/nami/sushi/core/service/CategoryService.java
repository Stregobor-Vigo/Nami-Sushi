package com.nami.sushi.core.service;

import com.nami.sushi.core.entity.Category;
import com.nami.sushi.core.exception.ApiException;
import com.nami.sushi.core.repository.CategoryRepository;
import com.nami.sushi.web.dto.request.CategoryRequest;
import com.nami.sushi.web.dto.response.CategoryResponseDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categoryRepository;

    @Transactional(readOnly = true)
    public List<CategoryResponseDto> getCategories() {
        return categoryRepository.findAllByOrderByNameAsc().stream().map(this::toResponseDto).toList();
    }

    @Transactional
    public CategoryResponseDto createCategory(CategoryRequest request) {
        Category category = new Category();
        category.setName(request.name().strip());
        return toResponseDto(categoryRepository.save(category));
    }

    @Transactional
    public CategoryResponseDto updateCategory(Long id, CategoryRequest request) {
        Category category = getCategory(id);
        category.setName(request.name().strip());
        return toResponseDto(category);
    }

    @Transactional
    public void deleteCategory(Long id) {
        categoryRepository.delete(getCategory(id));
    }

    public Category getCategory(Long id) {
        return categoryRepository.findById(id).orElseThrow(() -> ApiException.notFound("Category"));
    }

    public CategoryResponseDto toResponseDto(Category category) {
        return new CategoryResponseDto(category.getId(), category.getName());
    }
}
