import { useQuery } from '@tanstack/react-query';
import { Area, Bar, CartesianGrid, ComposedChart, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Alert, Button, Card, Col, DatePicker, Empty, Row, Segmented, Skeleton, Statistic, Table, Typography } from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { useMemo, useState } from 'react';
import { fetchStatsOverview } from '../api/stats';
import { StatsRange } from '../types';
import { formatAZN, formatDateTime } from '../utils/format';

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

export default function DashboardPage() {
  const [range, setRange] = useState<StatsRange>('WEEKLY');
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs]>(defaultRange('WEEKLY'));

  const query = useQuery({
    queryKey: ['dashboard-overview', range, dateRange[0].format('YYYY-MM-DD'), dateRange[1].format('YYYY-MM-DD')],
    queryFn: () =>
      fetchStatsOverview({
        range,
        from: dateRange[0].format('YYYY-MM-DD'),
        to: dateRange[1].format('YYYY-MM-DD'),
      }),
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchInterval: 10000,
  });

  const cashFlowSeries = useMemo(() => {
    const profitByPeriod = new Map(query.data?.profitOverTime.map((item) => [item.period, Number(item.value)]) || []);
    const productByPeriod = new Map(query.data?.productsAddedOverTime.map((item) => [item.period, Number(item.value)]) || []);

    return (query.data?.revenueOverTime || []).map((item) => {
      const revenue = Number(item.value || 0);
      const profit = Number(profitByPeriod.get(item.period) || 0);
      return {
        period: item.period,
        revenue,
        cost: revenue - profit,
        profit,
        products: Number(productByPeriod.get(item.period) || 0),
      };
    });
  }, [query.data]);

  if (query.isError) {
    return (
      <Card className="panel-card">
        <Alert
          type="error"
          showIcon
          message="Dashboard data could not be loaded"
          description={queryErrorMessage(query.error)}
          action={
            <Button size="small" onClick={() => query.refetch()}>
              Retry
            </Button>
          }
        />
      </Card>
    );
  }

  if (query.isLoading) {
    return <Skeleton active paragraph={{ rows: 12 }} />;
  }

  if (!query.data) {
    return <Empty description="No dashboard data available" />;
  }

  const raw = query.data as any;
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
  const averageSalePrice = Number(allProducts.averageSalePrice || 0);
  const newCustomersCount = Number(allProducts.newCustomersCount || 0);
  const moneyCirculation = totalRevenue + totalCost;
  const profitMargin = totalRevenue === 0 ? 0 : (totalProfit / totalRevenue) * 100;

  const latestAddedProducts = raw.latestAddedProducts || [];
  const latestUpdatedProducts = raw.latestUpdatedProducts || [];

  return (
    <div className="page-grid">
      <Card className="panel-card analytics-hero">
        <Row gutter={[16, 16]} justify="space-between" align="middle">
          <Col flex="auto">
            <Typography.Title level={3} className="hero-title">
              Dashboard
            </Typography.Title>
            <Typography.Paragraph className="hero-subtitle">
              Cash flow and statistics update instantly when a product is added. Metrics are status-independent.
            </Typography.Paragraph>
            <div className="hero-chip-row">
              <span className="hero-chip">Live updates on create</span>
              <span className="hero-chip">Auto refresh every 10s</span>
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
                  allowClear={false}
                  value={dateRange}
                  onChange={(value) => {
                    if (value && value[0] && value[1]) {
                      setDateRange([value[0], value[1]]);
                    }
                  }}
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
            <Statistic title="Money Circulation" value={formatAZN(moneyCirculation)} />
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="kpi-card metric-card">
            <Statistic title="Average Ticket" value={formatAZN(averageSalePrice)} />
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="kpi-card metric-card">
            <Statistic title="Profit Margin" value={profitMargin.toFixed(2)} suffix="%" />
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="kpi-card metric-card">
            <Statistic title="New Customers" value={newCustomersCount} />
          </Card>
        </Col>
      </Row>

      <Card title="Cash Flow Timeline" className="panel-card chart-card">
        {cashFlowSeries.length === 0 ? (
          <Empty description="No data in selected period" />
        ) : (
          <div className="chart-wrap">
            <ResponsiveContainer>
              <ComposedChart data={cashFlowSeries}>
                <defs>
                  <linearGradient id="dashboardRevenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={chartPalette.revenue} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={chartPalette.revenue} stopOpacity={0.05} />
                  </linearGradient>
                  <linearGradient id="dashboardCostFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={chartPalette.cost} stopOpacity={0.27} />
                    <stop offset="95%" stopColor={chartPalette.cost} stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={chartPalette.grid} />
                <XAxis dataKey="period" tick={chartAxisTick} tickLine={chartAxisLine} axisLine={chartAxisLine} />
                <YAxis yAxisId="left" tick={chartAxisTick} tickLine={chartAxisLine} axisLine={chartAxisLine} />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  allowDecimals={false}
                  tick={chartAxisTick}
                  tickLine={chartAxisLine}
                  axisLine={chartAxisLine}
                />
                <Tooltip
                  wrapperClassName="chart-tooltip"
                  contentStyle={chartTooltipContentStyle}
                  labelStyle={chartTooltipLabelStyle}
                  itemStyle={chartTooltipItemStyle}
                />
                <Legend wrapperStyle={chartLegendStyle} />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="revenue"
                  stroke={chartPalette.revenue}
                  strokeWidth={2.3}
                  fill="url(#dashboardRevenueFill)"
                  name="Cash In"
                />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="cost"
                  stroke={chartPalette.cost}
                  strokeWidth={2.2}
                  fill="url(#dashboardCostFill)"
                  name="Cash Out"
                />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="profit"
                  stroke={chartPalette.profit}
                  strokeWidth={2.5}
                  strokeDasharray="5 2"
                  fill="transparent"
                  name="Net Cash Flow"
                />
                <Bar
                  yAxisId="right"
                  dataKey="products"
                  fill={chartPalette.products}
                  name="Products Added"
                  barSize={18}
                  radius={[4, 4, 0, 0]}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={12}>
          <Card title="Latest Added Products" className="panel-card">
            <Table
              className="compact-table"
              rowKey="id"
              pagination={false}
              dataSource={latestAddedProducts}
              columns={[
                { title: 'Title', dataIndex: 'title' },
                { title: 'Customer', dataIndex: 'customerInstagramName', render: (value: string) => value || '-' },
                { title: 'Cost', dataIndex: 'costPrice', render: (value: number) => formatAZN(value) },
                { title: 'Sale', dataIndex: 'salePrice', render: (value: number) => formatAZN(value) },
                { title: 'Added', dataIndex: 'createdAt', render: (value: string) => formatDateTime(value) },
              ]}
              size="small"
            />
          </Card>
        </Col>
        <Col xs={24} xl={12}>
          <Card title="Latest Updated Products" className="panel-card">
            <Table
              className="compact-table"
              rowKey="id"
              pagination={false}
              dataSource={latestUpdatedProducts}
              columns={[
                { title: 'Title', dataIndex: 'title' },
                { title: 'Customer', dataIndex: 'customerInstagramName', render: (value: string) => value || '-' },
                { title: 'Cost', dataIndex: 'costPrice', render: (value: number) => formatAZN(value) },
                { title: 'Sale', dataIndex: 'salePrice', render: (value: number) => formatAZN(value) },
                { title: 'Updated', dataIndex: 'updatedAt', render: (value: string) => formatDateTime(value) },
              ]}
              size="small"
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
