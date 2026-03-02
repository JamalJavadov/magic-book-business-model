package com.magicstory.manager.service;

import com.magicstory.manager.dto.CustomerProductsResponse;
import com.magicstory.manager.dto.CustomerRequest;
import com.magicstory.manager.dto.CustomerResponse;
import com.magicstory.manager.dto.PagedResponse;

public interface CustomerService {
    PagedResponse<CustomerResponse> getCustomers(String search, int page, int size, String sort);
    CustomerResponse createCustomer(CustomerRequest request);
    CustomerResponse getCustomerById(String id);
    CustomerResponse updateCustomer(String id, CustomerRequest request);
    void deleteCustomer(String id);
    CustomerProductsResponse getCustomerProducts(String id);
}
