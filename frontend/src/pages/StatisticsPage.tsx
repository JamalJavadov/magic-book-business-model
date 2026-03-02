import { useQuery } from '@tanstack/react-query';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Alert, Button, Card, Col, DatePicker, Empty, Row, Segmented, Select, Skeleton, Statistic, Table, Typography } from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { useMemo, useState } from 'react';
import { fetchCustomers } from '../api/customers';
import { fetchStatsOverview } from '../api/stats';
import { StatsRange } from '../types';
import { formatAZN } from '../utils/format';

const { RangePicker } = DatePicker;

function defaultRange(range: StatsRange): [Dayjs, Dayjs] {
  if (range === 'WEEKLY') return [dayjs().subtract(6, 'day'), dayjs()];
  if (range === 'MONTHLY') return [dayjs().subtract(29, 'day'), dayjs()];
  return [dayjs().subtract(364, 'day'), dayjs()];
}

function queryErrorMessage(error: unknown): string {
  const typed = error as { response?: { data?: { message?: string } }; message?: string } | undefined;
  return typed?.response?.data?.message || typed?.message || 'Please try again.';
}

const chartPalette = {
  revenue: '#445064',
  cost: '#667286',
  profit: '#242d3c',
  products: '#525f73',
  customers: '#7d8798',
  grid: '#d3d9e2',
  axis: '#4f5b6d',
  axisLine: '#c4cbd6',
};

const chartAxisTick = { fill: chartPalette.axis, fontSize: 12, fontWeight: 600 };
const chartAxisLine = { stroke: chartPalette.axisLine };
const chartLegendStyle = { color: '#364153', fontSize: 12, fontWeight: 600, paddingTop: 10 };
const chartTooltipContentStyle = {
  backgroundColor: '#ffffff',
  border: '1px solid #cdd3dc',
  borderRadius: '10px',
  boxShadow: '0 10px 24px rgba(17, 24, 37, 0.14)',
};
const chartTooltipLabelStyle = { color: '#232d3d', fontWeight: 700 };
const chartTooltipItemStyle = { color: '#3e495c', fontWeight: 600 };

export default function StatisticsPage() {
  const [range, setRange] = useState<StatsRange>('MONTHLY');
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs]>(defaultRange('MONTHLY'));
  const [customerId, setCustomerId] = useState<string | undefined>(undefined);

  const customersQuery = useQuery({
    queryKey: ['stats-customers'],
    queryFn: () => fetchCustomers({ page: 0, size: 300, sort: 'instagramName,asc' }),
  });

  const statsQuery = useQuery({
    queryKey: [
      'stats-page',
      range,
      dateRange[0].format('YYYY-MM-DD'),
      dateRange[1].format('YYYY-MM-DD'),
      customerId || 'all',
    ],
    queryFn: () =>
      fetchStatsOverview({
        range,
        from: dateRange[0].format('YYYY-MM-DD'),
        to: dateRange[1].format('YYYY-MM-DD'),
        customerId,
      }),
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: 10000,
  });

  const joinedSeries = useMemo(() => {
    const profitMap = new Map(statsQuery.data?.profitOverTime.map((item) => [item.period, Number(item.value)]) || []);
    const customersMap = new Map(statsQuery.data?.newCustomersOverTime.map((item) => [item.period, Number(item.value)]) || []);
    const productsMap = new Map(statsQuery.data?.productsAddedOverTime.map((item) => [item.period, Number(item.value)]) || []);

    return (statsQuery.data?.revenueOverTime || []).map((item) => {
      const revenue = Number(item.value || 0);
      const profit = Number(profitMap.get(item.period) || 0);
      return {
        period: item.period,
        revenue,
        cost: revenue - profit,
        profit,
        newCustomers: Number(customersMap.get(item.period) || 0),
        productsAdded: Number(productsMap.get(item.period) || 0),
      };
    });
  }, [statsQuery.data]);

  if (statsQuery.isError) {
    return (
      <Card className="panel-card">
        <Alert
          type="error"
          showIcon
          message="Statistics data could not be loaded"
          description={queryErrorMessage(statsQuery.error)}
          action={
            <Button size="small" onClick={() => statsQuery.refetch()}>
              Retry
            </Button>
          }
        />
      </Card>
    );
  }

  if (statsQuery.isLoading) {
    return <Skeleton active paragraph={{ rows: 12 }} />;
  }

  if (!statsQuery.data) {
    return <Empty description="No statistics data available" />;
  }

  const raw = statsQuery.data as any;
  const allProducts = raw.allProducts || {
    totalProductsAdded: raw.totalProductsAdded || 0,
    totalSalesCount: raw.totalSalesCount || 0,
    totalRevenue: raw.totalRevenueAll || 0,
    totalCost: raw.totalCostAll || 0,
    totalProfit: raw.totalProfitAll || 0,
    averageSalePrice: raw.averageSalePrice || 0,
    newCustomersCount: raw.newCustomersCount || 0,
  };

  const totalRevenue = Number(allProducts.totalRevenue || 0);
  const totalCost = Number(allProducts.totalCost || 0);
  const totalProfit = Number(allProducts.totalProfit || 0);
  const totalProductsAdded = Number(allProducts.totalProductsAdded || 0);
  const totalSalesCount = Number(allProducts.totalSalesCount || 0);
  const averageSalePrice = Number(allProducts.averageSalePrice || 0);
  const newCustomersCount = Number(allProducts.newCustomersCount || 0);
  const circulation = totalRevenue + totalCost;
  const margin = totalRevenue === 0 ? 0 : (totalProfit / totalRevenue) * 100;

  const topCustomersByRevenue =
    raw.topCustomersByRevenue ||
    (raw.topCustomersBySalePrice || []).map((item: any) => ({
      ...item,
      totalRevenue: item.totalRevenue ?? item.totalSalePrice ?? 0,
    }));
  const topCustomersByProductCount = raw.topCustomersByProductCount || [];
  const topCustomersByProfit = raw.topCustomersByProfit || [];

  return (
    <div className="page-grid">
      <Card className="panel-card analytics-hero">
        <Row gutter={[16, 16]} justify="space-between" align="middle">
          <Col flex="auto">
            <Typography.Title level={3} className="hero-title">
              Advanced Statistics
            </Typography.Title>
            <Typography.Paragraph className="hero-subtitle">
              Cash-flow analysis with customer segmentation. Product status does not drive these metrics.
            </Typography.Paragraph>
            <div className="hero-chip-row">
              <span className="hero-chip">Real-time after product add</span>
              <span className="hero-chip">Filter by customer and date range</span>
            </div>
          </Col>
          <Col>
            <Row gutter={[10, 10]} justify="end">
              <Col>
                <Segmented
                  options={[
                    { label: 'Weekly', value: 'WEEKLY' },
                    { label: 'Monthly', value: 'MONTHLY' },
                    { label: 'Yearly', value: 'YEARLY' },
                  ]}
                  value={range}
                  onChange={(value) => {
                    const next = value as StatsRange;
                    setRange(next);
                    setDateRange(defaultRange(next));
                  }}
                />
              </Col>
              <Col>
                <RangePicker
                  value={dateRange}
                  allowClear={false}
                  onChange={(value) => {
                    if (value && value[0] && value[1]) {
                      setDateRange([value[0], value[1]]);
                    }
                  }}
                />
              </Col>
              <Col>
                <Select
                  allowClear
                  placeholder="All customers"
                  style={{ width: 220 }}
                  value={customerId}
                  onChange={(value) => setCustomerId(value)}
                  options={(customersQuery.data?.content || []).map((customer) => ({
                    label: customer.instagramName,
                    value: customer.id,
                  }))}
                />
              </Col>
            </Row>
          </Col>
        </Row>
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={12} xl={6}>
          <Card className="kpi-card metric-card">
            <Statistic title="Products Added" value={totalProductsAdded} />
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="kpi-card metric-card">
            <Statistic title="Cash In (Revenue)" value={formatAZN(totalRevenue)} />
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="kpi-card metric-card">
            <Statistic title="Cash Out (Cost)" value={formatAZN(totalCost)} />
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="kpi-card metric-card">
            <Statistic title="Net Cash Flow" value={formatAZN(totalProfit)} />
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="kpi-card metric-card">
            <Statistic title="Money Circulation" value={formatAZN(circulation)} />
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="kpi-card metric-card">
            <Statistic title="Transactions Count" value={totalSalesCount} />
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="kpi-card metric-card">
            <Statistic title="Average Ticket" value={formatAZN(averageSalePrice)} />
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="kpi-card metric-card">
            <Statistic title="Profit Margin" value={margin.toFixed(2)} suffix="%" />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={15}>
          <Card title="Cash Flow Over Time" className="panel-card chart-card">
            {joinedSeries.length === 0 ? (
              <Empty description="No trend data" />
            ) : (
              <div className="chart-wrap">
                <ResponsiveContainer>
                  <ComposedChart data={joinedSeries}>
                    <defs>
                      <linearGradient id="statsRevenueFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={chartPalette.revenue} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={chartPalette.revenue} stopOpacity={0.05} />
                      </linearGradient>
                      <linearGradient id="statsCostFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={chartPalette.cost} stopOpacity={0.27} />
                        <stop offset="95%" stopColor={chartPalette.cost} stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartPalette.grid} />
                    <XAxis dataKey="period" tick={chartAxisTick} tickLine={chartAxisLine} axisLine={chartAxisLine} />
                    <YAxis tick={chartAxisTick} tickLine={chartAxisLine} axisLine={chartAxisLine} />
                    <Tooltip
                      wrapperClassName="chart-tooltip"
                      contentStyle={chartTooltipContentStyle}
                      labelStyle={chartTooltipLabelStyle}
                      itemStyle={chartTooltipItemStyle}
                    />
                    <Legend wrapperStyle={chartLegendStyle} />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke={chartPalette.revenue}
                      strokeWidth={2.3}
                      fill="url(#statsRevenueFill)"
                      name="Cash In"
                    />
                    <Area
                      type="monotone"
                      dataKey="cost"
                      stroke={chartPalette.cost}
                      strokeWidth={2.2}
                      fill="url(#statsCostFill)"
                      name="Cash Out"
                    />
                    <Line
                      type="monotone"
                      dataKey="profit"
                      stroke={chartPalette.profit}
                      strokeWidth={2.5}
                      strokeDasharray="5 2"
                      name="Net Cash Flow"
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </Col>
        <Col xs={24} xl={9}>
          <Card title="Growth Dynamics" className="panel-card chart-card">
            {joinedSeries.length === 0 ? (
              <Empty description="No growth data" />
            ) : (
              <div className="chart-wrap">
                <ResponsiveContainer>
                  <ComposedChart data={joinedSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartPalette.grid} />
                    <XAxis dataKey="period" tick={chartAxisTick} tickLine={chartAxisLine} axisLine={chartAxisLine} />
                    <YAxis allowDecimals={false} tick={chartAxisTick} tickLine={chartAxisLine} axisLine={chartAxisLine} />
                    <Tooltip
                      wrapperClassName="chart-tooltip"
                      contentStyle={chartTooltipContentStyle}
                      labelStyle={chartTooltipLabelStyle}
                      itemStyle={chartTooltipItemStyle}
                    />
                    <Legend wrapperStyle={chartLegendStyle} />
                    <Bar dataKey="productsAdded" fill={chartPalette.products} name="Products Added" radius={[5, 5, 0, 0]} />
                    <Bar dataKey="newCustomers" fill={chartPalette.customers} name="New Customers" radius={[5, 5, 0, 0]} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={8}>
          <Card title="Top Customers by Product Count" className="panel-card">
            <Table
              className="compact-table"
              size="small"
              rowKey="customerId"
              pagination={false}
              dataSource={topCustomersByProductCount}
              columns={[
                { title: 'Customer', dataIndex: 'instagramName', render: (value: string) => value || '-' },
                { title: 'Products', dataIndex: 'productCount' },
              ]}
            />
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <Card title="Top Customers by Profit" className="panel-card">
            <Table
              className="compact-table"
              size="small"
              rowKey="customerId"
              pagination={false}
              dataSource={topCustomersByProfit}
              columns={[
                { title: 'Customer', dataIndex: 'instagramName', render: (value: string) => value || '-' },
                { title: 'Profit', dataIndex: 'totalProfit', render: (value: number) => formatAZN(value) },
              ]}
            />
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <Card title="Top Customers by Revenue" className="panel-card">
            <Table
              className="compact-table"
              size="small"
              rowKey="customerId"
              pagination={false}
              dataSource={topCustomersByRevenue}
              columns={[
                { title: 'Customer', dataIndex: 'instagramName', render: (value: string) => value || '-' },
                { title: 'Revenue', dataIndex: 'totalRevenue', render: (value: number) => formatAZN(value) },
              ]}
            />
          </Card>
        </Col>
      </Row>

      <Card className="panel-card metric-card">
        <Statistic title="New Customers in Range" value={newCustomersCount} />
      </Card>
    </div>
  );
}
