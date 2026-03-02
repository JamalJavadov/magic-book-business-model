import { QueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { Product, SeriesPoint, StatsMetrics, StatsOverview } from '../types';

function addSeriesValue(series: SeriesPoint[], period: string, delta: number): SeriesPoint[] {
  const next = [...series];
  const index = next.findIndex((item) => item.period === period);
  if (index === -1) {
    next.push({ period, value: delta });
  } else {
    next[index] = { ...next[index], value: Number(next[index].value || 0) + delta };
  }
  return next.sort((a, b) => a.period.localeCompare(b.period));
}

function patchMetrics(metrics: StatsMetrics, product: Product): StatsMetrics {
  const previousCount = Number(metrics.totalProductsAdded || 0);
  const nextCount = previousCount + 1;
  const nextRevenue = Number(metrics.totalRevenue || 0) + Number(product.salePrice || 0);
  const nextCost = Number(metrics.totalCost || 0) + Number(product.costPrice || 0);
  const nextProfit = Number(metrics.totalProfit || 0) + Number(product.profit || 0);

  return {
    ...metrics,
    totalProductsAdded: nextCount,
    totalSalesCount: Number(metrics.totalSalesCount || 0) + 1,
    totalRevenue: nextRevenue,
    totalCost: nextCost,
    totalProfit: nextProfit,
    averageSalePrice: nextCount === 0 ? 0 : nextRevenue / nextCount,
  };
}

function prependUnique(products: Product[], product: Product, limit = 8): Product[] {
  return [product, ...products.filter((item) => item.id !== product.id)].slice(0, limit);
}

function isProductRelevantForOverview(overview: StatsOverview, product: Product): boolean {
  if (overview.customerId && overview.customerId !== (product.customerId || undefined)) {
    return false;
  }

  const now = dayjs();
  const from = dayjs(overview.from);
  const to = dayjs(overview.to);
  return !now.isBefore(from, 'day') && !now.isAfter(to, 'day');
}

function patchOverview(overview: StatsOverview, product: Product): StatsOverview {
  if (!isProductRelevantForOverview(overview, product)) {
    return overview;
  }

  const period = dayjs().format('YYYY-MM-DD');
  const nextAllProducts = patchMetrics(overview.allProducts, product);

  return {
    ...overview,
    allProducts: nextAllProducts,
    soldOnly: patchMetrics(overview.soldOnly || overview.allProducts, product),
    revenueOverTime: addSeriesValue(overview.revenueOverTime || [], period, Number(product.salePrice || 0)),
    profitOverTime: addSeriesValue(overview.profitOverTime || [], period, Number(product.profit || 0)),
    productsAddedOverTime: addSeriesValue(overview.productsAddedOverTime || [], period, 1),
    latestAddedProducts: prependUnique(overview.latestAddedProducts || [], product),
    latestUpdatedProducts: prependUnique(overview.latestUpdatedProducts || [], product),
  };
}

export function applyProductCreateOptimisticStats(queryClient: QueryClient, product: Product): void {
  queryClient.setQueriesData({ queryKey: ['dashboard-overview'] }, (old: unknown) => {
    if (!old) {
      return old;
    }
    return patchOverview(old as StatsOverview, product);
  });

  queryClient.setQueriesData({ queryKey: ['stats-page'] }, (old: unknown) => {
    if (!old) {
      return old;
    }
    return patchOverview(old as StatsOverview, product);
  });
}
