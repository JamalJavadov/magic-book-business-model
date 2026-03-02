import apiClient from './client';
import { Customer, CustomerPayload, CustomerProductsResponse, PagedResponse } from '../types';

interface CustomerQuery {
  search?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export async function fetchCustomers(params: CustomerQuery): Promise<PagedResponse<Customer>> {
  const { data } = await apiClient.get<PagedResponse<Customer>>('/customers', { params });
  return data;
}

export async function fetchCustomerById(id: string): Promise<Customer> {
  const { data } = await apiClient.get<Customer>(`/customers/${id}`);
  return data;
}

export async function fetchCustomerProducts(id: string): Promise<CustomerProductsResponse> {
  const { data } = await apiClient.get<CustomerProductsResponse>(`/customers/${id}/products`);
  return data;
}

export async function createCustomer(payload: CustomerPayload): Promise<Customer> {
  const { data } = await apiClient.post<Customer>('/customers', payload);
  return data;
}

export async function updateCustomer(id: string, payload: CustomerPayload): Promise<Customer> {
  const { data } = await apiClient.put<Customer>(`/customers/${id}`, payload);
  return data;
}

export async function deleteCustomer(id: string): Promise<void> {
  await apiClient.delete(`/customers/${id}`);
}
