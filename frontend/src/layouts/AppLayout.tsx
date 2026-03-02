import {
  BarChartOutlined,
  BookOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { Button, Layout, Menu, Typography } from 'antd';
import { useMemo, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';

const { Header, Sider, Content } = Layout;

const menuItems = [
  { key: '/', icon: <BarChartOutlined />, label: <Link to="/">Dashboard</Link> },
  { key: '/customers', icon: <TeamOutlined />, label: <Link to="/customers">Customers</Link> },
  { key: '/products', icon: <BookOutlined />, label: <Link to="/products">Books / Products</Link> },
  { key: '/statistics', icon: <BarChartOutlined />, label: <Link to="/statistics">Statistics</Link> },
];

export default function AppLayout() {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  const selectedKey = useMemo(() => {
    if (location.pathname.startsWith('/customers')) return '/customers';
    if (location.pathname.startsWith('/products')) return '/products';
    if (location.pathname.startsWith('/statistics')) return '/statistics';
    return '/';
  }, [location.pathname]);

  return (
    <Layout className="app-shell">
      <Sider className="app-sider" collapsible collapsed={collapsed} trigger={null} breakpoint="lg" width={272}>
        <div className="brand-wrap">
          <div className="brand-dot" />
          {!collapsed && (
            <div>
              <Typography.Title level={4} className="brand-title">
                Magic Ledger
              </Typography.Title>
              <Typography.Text className="brand-subtitle">
                Business Control Center
              </Typography.Text>
            </div>
          )}
        </div>
        <Menu mode="inline" theme="dark" selectedKeys={[selectedKey]} items={menuItems} style={{ borderRight: 0 }} />
      </Sider>
      <Layout>
        <Header className="header-wrap">
          <Button
            className="header-toggle"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed((prev) => !prev)}
          />
          <Typography.Title level={4} className="header-title">
            Product & Cashflow Operations
          </Typography.Title>
        </Header>
        <Content className="app-content">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
