import apiClient from './client';
import { CustomerStatsResponse, StatsOverview, StatsRange } from '../types';

interface StatsQuery {
  range: StatsRange;
  from?: string;
  to?: string;
  customerId?: string;
}

export async function fetchStatsOverview(params: StatsQuery): Promise<StatsOverview> {
  const { data } = await apiClient.get<StatsOverview>('/stats/overview', {
    params: {
      ...params,
      range: params.range.toLowerCase(),
    },
  });
  return data;
}

export async function fetchCustomerStats(
  customerId: string,
  params: { from?: string; to?: string },
): Promise<CustomerStatsResponse> {
  const { data } = await apiClient.get<CustomerStatsResponse>(`/stats/customer/${customerId}`, { params });
  return data;
}
