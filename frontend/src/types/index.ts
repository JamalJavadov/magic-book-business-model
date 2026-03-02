export type ProductStatus = 'PENDING' | 'SOLD';
export type StatsRange = 'WEEKLY' | 'MONTHLY' | 'YEARLY';

export interface PagedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ApiError {
  message: string;
  details?: string[];
}

export interface Customer {
  id: string;
  instagramName: string;
  whatsappNumber: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerPayload {
  instagramName: string;
  whatsappNumber: string;
  description?: string;
}

export interface Product {
  id: string;
  title: string;
  customerId?: string | null;
  customerInstagramName?: string | null;
  status: ProductStatus;
  soldAt?: string | null;
  createdAt: string;
  updatedAt: string;
  currency: 'AZN';
  costPrice: number;
  salePrice: number;
  profit: number;
  coverFileId?: string | null;
  coverMeta?: CoverMeta | null;
  coverUrl?: string | null;
}

export interface CoverMeta {
  width: number;
  height: number;
  sizeBytes: number;
  mimeType: string;
}

export interface ProductPayload {
  title: string;
  customerId?: string;
  status: ProductStatus;
  costPrice: number;
  salePrice: number;
}

export interface CustomerProductsTotals {
  totalProducts: number;
  soldProducts: number;
  totalSalePrice: number;
  totalCostPrice: number;
  totalProfit: number;
}

export interface CustomerProductsResponse {
  customer: Customer;
  products: Product[];
  totals: CustomerProductsTotals;
}

export interface SeriesPoint {
  period: string;
  value: number;
}

export interface TopCustomerMetric {
  customerId: string;
  instagramName?: string;
  productCount: number;
  totalRevenue: number;
  totalProfit: number;
}

export interface StatsMetrics {
  totalProductsAdded: number;
  totalSalesCount: number;
  totalRevenue: number;
  totalCost: number;
  totalProfit: number;
  averageSalePrice: number;
  newCustomersCount: number;
}

export interface StatsOverview {
  range: StatsRange;
  from: string;
  to: string;
  customerId?: string;
  allProducts: StatsMetrics;
  soldOnly: StatsMetrics;

  topCustomersByProductCount: TopCustomerMetric[];
  topCustomersByRevenue: TopCustomerMetric[];
  topCustomersByProfit: TopCustomerMetric[];

  revenueOverTime: SeriesPoint[];
  profitOverTime: SeriesPoint[];
  newCustomersOverTime: SeriesPoint[];
  productsAddedOverTime: SeriesPoint[];

  latestAddedProducts: Product[];
  latestUpdatedProducts: Product[];
}

export interface CustomerStatsResponse {
  customer: Customer;
  overview: StatsOverview;
}
