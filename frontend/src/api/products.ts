import apiClient from './client';
import { PagedResponse, Product, ProductPayload, ProductStatus } from '../types';

interface ProductQuery {
  search?: string;
  status?: ProductStatus;
  customerId?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export async function fetchProducts(params: ProductQuery): Promise<PagedResponse<Product>> {
  const { data } = await apiClient.get<PagedResponse<Product>>('/products', { params });
  return data;
}

export async function fetchProductById(id: string): Promise<Product> {
  const { data } = await apiClient.get<Product>(`/products/${id}`);
  return data;
}

export async function createProduct(payload: ProductPayload): Promise<Product> {
  const { data } = await apiClient.post<Product>('/products', payload);
  return data;
}

export async function updateProduct(id: string, payload: ProductPayload): Promise<Product> {
  const { data } = await apiClient.put<Product>(`/products/${id}`, payload);
  return data;
}

export async function deleteProduct(id: string): Promise<void> {
  await apiClient.delete(`/products/${id}`);
}

export async function updateProductStatus(id: string, status: ProductStatus): Promise<Product> {
  const { data } = await apiClient.patch<Product>(`/products/${id}/status`, { status });
  return data;
}

export async function uploadProductCover(id: string, file: File): Promise<Product> {
  const formData = new FormData();
  formData.append('file', file);

  const { data } = await apiClient.post<Product>(`/products/${id}/cover`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

  return data;
}
