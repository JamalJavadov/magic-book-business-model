import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  App as AntApp,
  Button,
  Card,
  Descriptions,
  Drawer,
  Form,
  Input,
  Modal,
  Popconfirm,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
} from 'antd';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createCustomer,
  deleteCustomer,
  fetchCustomerProducts,
  fetchCustomers,
  updateCustomer,
} from '../api/customers';
import { Customer, CustomerPayload } from '../types';
import { formatAZN, formatDateTime } from '../utils/format';

export default function CustomersPage() {
  const { message } = AntApp.useApp();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  const [form] = Form.useForm<CustomerPayload>();

  const customersQuery = useQuery({
    queryKey: ['customers', search, page, size],
    queryFn: () =>
      fetchCustomers({
        search,
        page: page - 1,
        size,
        sort: 'createdAt,desc',
      }),
  });

  const customerProductsQuery = useQuery({
    queryKey: ['customer-products', selectedCustomerId],
    queryFn: () => fetchCustomerProducts(selectedCustomerId as string),
    enabled: Boolean(selectedCustomerId),
  });

  const saveMutation = useMutation({
    mutationFn: async (payload: CustomerPayload) => {
      if (editingCustomer) {
        return updateCustomer(editingCustomer.id, payload);
      }
      return createCustomer(payload);
    },
    onSuccess: () => {
      message.success(editingCustomer ? 'Customer updated' : 'Customer created');
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['customer-products'] });
      setModalOpen(false);
      setEditingCustomer(null);
      form.resetFields();
    },
    onError: (error: any) => {
      const apiMessage = error?.response?.data?.message as string | undefined;
      const firstDetail = error?.response?.data?.details?.[0] as string | undefined;

      if (apiMessage && firstDetail) {
        message.error(`${apiMessage}: ${firstDetail}`);
        return;
      }

      if (apiMessage) {
        message.error(apiMessage);
        return;
      }

      if (!error?.response) {
        message.error('Failed to save customer (network/CORS issue). Check backend and CORS_ALLOWED_ORIGINS.');
        return;
      }

      message.error('Failed to save customer');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteCustomer,
    onSuccess: () => {
      message.success('Customer deleted');
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['customer-products'] });
    },
    onError: (error: any) => {
      message.error(error?.response?.data?.message || 'Failed to delete customer');
    },
  });

  const columns = useMemo(
    () => [
      {
        title: 'Instagram',
        dataIndex: 'instagramName',
        render: (_: string, record: Customer) => (
          <Button type="link" onClick={() => setSelectedCustomerId(record.id)} style={{ paddingInline: 0 }}>
            {record.instagramName}
          </Button>
        ),
      },
      { title: 'WhatsApp', dataIndex: 'whatsappNumber' },
      {
        title: 'Description',
        dataIndex: 'description',
        render: (value: string) => value || '-',
      },
      {
        title: 'Created',
        dataIndex: 'createdAt',
        render: (value: string) => formatDateTime(value),
      },
      {
        title: 'Actions',
        render: (_: unknown, record: Customer) => (
          <Space>
            <Button
              onClick={() => {
                setEditingCustomer(record);
                form.setFieldsValue({
                  instagramName: record.instagramName,
                  whatsappNumber: record.whatsappNumber,
                  description: record.description,
                });
                setModalOpen(true);
              }}
            >
              Edit
            </Button>
            <Popconfirm
              title="Delete customer"
              description="This will also unassign the customer from related products."
              onConfirm={() => deleteMutation.mutate(record.id)}
            >
              <Button danger loading={deleteMutation.isPending}>Delete</Button>
            </Popconfirm>
          </Space>
        ),
      },
    ],
    [deleteMutation.isPending, form],
  );

  return (
    <Card className="panel-card" title="Customers">
      <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }} wrap>
        <Input.Search
          placeholder="Search by instagramName or whatsappNumber"
          allowClear
          onSearch={(value) => {
            setSearch(value);
            setPage(1);
          }}
          style={{ maxWidth: 380 }}
        />

        <Button
          type="primary"
          onClick={() => {
            setEditingCustomer(null);
            form.resetFields();
            setModalOpen(true);
          }}
        >
          Add Customer
        </Button>
      </Space>

      <Table
        rowKey="id"
        loading={customersQuery.isLoading}
        columns={columns}
        dataSource={customersQuery.data?.content || []}
        pagination={{
          current: page,
          pageSize: size,
          total: customersQuery.data?.totalElements,
          onChange: (nextPage, nextSize) => {
            setPage(nextPage);
            setSize(nextSize);
          },
        }}
      />

      <Modal
        title={editingCustomer ? 'Edit Customer' : 'Create Customer'}
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          setEditingCustomer(null);
          form.resetFields();
        }}
        onOk={() => form.submit()}
        confirmLoading={saveMutation.isPending}
      >
        <Form form={form} layout="vertical" onFinish={(values) => saveMutation.mutate(values)}>
          <Form.Item
            name="instagramName"
            label="Instagram Name"
            rules={[
              { required: true, message: 'Instagram name is required' },
              { min: 2, message: 'At least 2 characters' },
            ]}
          >
            <Input placeholder="@customer_handle" />
          </Form.Item>
          <Form.Item
            name="whatsappNumber"
            label="WhatsApp Number"
            rules={[{ required: true, message: 'WhatsApp number is required' }]}
          >
            <Input placeholder="+994501234567 or 0501234567" />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea rows={3} maxLength={2000} />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="Customer Details"
        width={900}
        open={Boolean(selectedCustomerId)}
        onClose={() => setSelectedCustomerId(null)}
      >
        {customerProductsQuery.isLoading || !customerProductsQuery.data ? (
          <Typography.Text type="secondary">Loading customer details...</Typography.Text>
        ) : (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <Descriptions bordered column={1}>
              <Descriptions.Item label="Instagram">{customerProductsQuery.data.customer.instagramName}</Descriptions.Item>
              <Descriptions.Item label="WhatsApp">{customerProductsQuery.data.customer.whatsappNumber}</Descriptions.Item>
              <Descriptions.Item label="Description">{customerProductsQuery.data.customer.description || '-'}</Descriptions.Item>
              <Descriptions.Item label="Created At">{formatDateTime(customerProductsQuery.data.customer.createdAt)}</Descriptions.Item>
            </Descriptions>

            <Space size={16} wrap>
              <Card style={{ minWidth: 180 }}>
                <Statistic title="Products" value={customerProductsQuery.data.totals.totalProducts} />
              </Card>
              <Card style={{ minWidth: 180 }}>
                <Statistic title="Sold" value={customerProductsQuery.data.totals.soldProducts} />
              </Card>
              <Card style={{ minWidth: 180 }}>
                <Statistic title="Total Sale" value={formatAZN(customerProductsQuery.data.totals.totalSalePrice)} />
              </Card>
              <Card style={{ minWidth: 180 }}>
                <Statistic title="Total Cost" value={formatAZN(customerProductsQuery.data.totals.totalCostPrice)} />
              </Card>
              <Card style={{ minWidth: 180 }}>
                <Statistic title="Total Profit" value={formatAZN(customerProductsQuery.data.totals.totalProfit)} />
              </Card>
            </Space>

            <Table
              rowKey="id"
              dataSource={customerProductsQuery.data.products}
              pagination={false}
              columns={[
                { title: 'Title', dataIndex: 'title' },
                {
                  title: 'Status',
                  dataIndex: 'status',
                  render: (value: string) => (
                    <Tag className={value === 'SOLD' ? 'status-tag status-tag-solid' : 'status-tag status-tag-outline'}>
                      {value}
                    </Tag>
                  ),
                },
                { title: 'Sold At', dataIndex: 'soldAt', render: (value: string) => value || '-' },
                { title: 'Cost', dataIndex: 'costPrice', render: (value: number) => formatAZN(value) },
                { title: 'Sale', dataIndex: 'salePrice', render: (value: number) => formatAZN(value) },
                { title: 'Profit', dataIndex: 'profit', render: (value: number) => formatAZN(value) },
                {
                  title: 'Open',
                  render: (_: unknown, record: { id: string }) => (
                    <Link to={`/products/${record.id}`}>
                      <Button type="link">Open Product</Button>
                    </Link>
                  ),
                },
              ]}
            />
          </Space>
        )}
      </Drawer>
    </Card>
  );
}
