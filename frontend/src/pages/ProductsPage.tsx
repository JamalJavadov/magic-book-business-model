import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  App as AntApp,
  Button,
  Card,
  Form,
  Image,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Skeleton,
  Space,
  Table,
  Tag,
  Upload,
} from 'antd';
import type { UploadFile } from 'antd/es/upload/interface';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchCustomers } from '../api/customers';
import {
  createProduct,
  deleteProduct,
  fetchProducts,
  updateProduct,
  updateProductStatus,
  uploadProductCover,
} from '../api/products';
import { Customer, Product, ProductPayload, ProductStatus } from '../types';
import { buildFileUrl } from '../utils/files';
import { formatAZN, formatDateTime } from '../utils/format';
import { applyProductCreateOptimisticStats } from '../utils/statsCache';

interface ProductFormValues {
  title: string;
  customerId?: string;
  status: ProductStatus;
  costPrice: number;
  salePrice: number;
}

interface CoverThumbnailProps {
  title: string;
  fileId?: string | null;
  onPreview: (src: string) => void;
}

interface SaveMutationResult {
  mode: 'create' | 'update';
  product: Product;
  deferredCoverFile?: File | null;
}

function CoverThumbnail({ title, fileId, onPreview }: CoverThumbnailProps) {
  const src = buildFileUrl(fileId);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLoaded(false);
  }, [src]);

  if (!src) {
    return <div className="cover-thumb-placeholder">No cover</div>;
  }

  return (
    <button type="button" className="cover-thumb-button" onClick={() => onPreview(src)}>
      {!loaded && <Skeleton.Image active className="cover-thumb-skeleton" />}
      <img
        src={src}
        alt={title}
        className="cover-thumb-image"
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        style={{ opacity: loaded ? 1 : 0 }}
      />
    </button>
  );
}

export default function ProductsPage() {
  const { message } = AntApp.useApp();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProductStatus | undefined>(undefined);
  const [customerFilter, setCustomerFilter] = useState<string | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState<string | null>(null);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  const [form] = Form.useForm<ProductFormValues>();

  useEffect(() => {
    if (!uploadFile) {
      setUploadPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(uploadFile);
    setUploadPreviewUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [uploadFile]);

  const productsQuery = useQuery({
    queryKey: ['products', search, statusFilter, customerFilter, page, size],
    queryFn: () =>
      fetchProducts({
        search,
        status: statusFilter,
        customerId: customerFilter,
        page: page - 1,
        size,
        sort: 'createdAt,desc',
      }),
  });

  const customersQuery = useQuery({
    queryKey: ['customers-for-products'],
    queryFn: () => fetchCustomers({ page: 0, size: 300, sort: 'instagramName,asc' }),
  });

  const refreshAnalytics = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] }),
      queryClient.invalidateQueries({ queryKey: ['stats-page'] }),
      queryClient.refetchQueries({ queryKey: ['dashboard-overview'], type: 'active' }),
      queryClient.refetchQueries({ queryKey: ['stats-page'], type: 'active' }),
    ]);
  };

  const saveMutation = useMutation({
    mutationFn: async (values: ProductFormValues): Promise<SaveMutationResult> => {
      if (!editingProduct && !uploadFile) {
        throw new Error('Cover image is required');
      }

      const payload: ProductPayload = {
        title: values.title,
        customerId: values.customerId || undefined,
        status: values.status,
        costPrice: values.costPrice,
        salePrice: values.salePrice,
      };

      if (editingProduct) {
        const updated = await updateProduct(editingProduct.id, payload);
        if (uploadFile) {
          const updatedWithCover = await uploadProductCover(updated.id, uploadFile);
          return { mode: 'update', product: updatedWithCover };
        }
        return { mode: 'update', product: updated };
      }

      const created = await createProduct(payload);
      return {
        mode: 'create',
        product: created,
        deferredCoverFile: uploadFile,
      };
    },
    onSuccess: async (result) => {
      if (result.mode === 'create') {
        applyProductCreateOptimisticStats(queryClient, result.product);
      }

      message.success(result.mode === 'update' ? 'Product updated' : 'Product created');
      setModalOpen(false);
      setEditingProduct(null);
      setUploadFile(null);
      form.resetFields();

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['products'] }),
        refreshAnalytics(),
      ]);

      if (result.mode === 'create' && result.deferredCoverFile) {
        void uploadProductCover(result.product.id, result.deferredCoverFile)
          .then(() => queryClient.invalidateQueries({ queryKey: ['products'] }))
          .catch((error: any) => {
            message.warning(error?.response?.data?.message || 'Product created, but cover upload failed');
          });
      }
    },
    onError: (error: any) => {
      message.error(error?.response?.data?.message || error?.message || 'Failed to save product');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteProduct,
    onSuccess: async () => {
      message.success('Product deleted');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['products'] }),
        refreshAnalytics(),
      ]);
    },
    onError: (error: any) => {
      message.error(error?.response?.data?.message || 'Failed to delete product');
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ProductStatus }) => updateProductStatus(id, status),
    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['products'] }),
        queryClient.invalidateQueries({ queryKey: ['product-detail', variables.id] }),
      ]);
    },
    onError: (error: any) => {
      message.error(error?.response?.data?.message || 'Failed to update status');
    },
  });

  const customerOptions = (customersQuery.data?.content || []).map((customer: Customer) => ({
    value: customer.id,
    label: customer.instagramName,
  }));

  const columns = useMemo(
    () => [
      {
        title: 'Cover',
        dataIndex: 'coverFileId',
        width: 110,
        render: (_: string | undefined, record: Product) => (
          <CoverThumbnail
            title={record.title}
            fileId={record.coverFileId}
            onPreview={(src) => {
              setPreviewSrc(src);
              setPreviewOpen(true);
            }}
          />
        ),
      },
      {
        title: 'Title',
        dataIndex: 'title',
        render: (_: string, record: Product) => <Link to={`/products/${record.id}`}>{record.title}</Link>,
      },
      {
        title: 'Customer',
        dataIndex: 'customerInstagramName',
        render: (value: string) => value || '-',
      },
      {
        title: 'Status',
        render: (_: unknown, record: Product) => (
          <Select
            size="small"
            value={record.status}
            style={{ width: 120 }}
            onChange={(value) => statusMutation.mutate({ id: record.id, status: value })}
            options={[
              { label: 'PENDING', value: 'PENDING' },
              { label: 'SOLD', value: 'SOLD' },
            ]}
          />
        ),
      },
      { title: 'Cost', dataIndex: 'costPrice', render: (value: number) => formatAZN(value) },
      { title: 'Sale', dataIndex: 'salePrice', render: (value: number) => formatAZN(value) },
      {
        title: 'Profit',
        dataIndex: 'profit',
        render: (value: number) => (
          <Tag className={value >= 0 ? 'neutral-tag neutral-tag-strong' : 'neutral-tag neutral-tag-muted'}>
            {formatAZN(value)}
          </Tag>
        ),
      },
      {
        title: 'Updated',
        dataIndex: 'updatedAt',
        render: (value: string) => formatDateTime(value),
      },
      {
        title: 'Actions',
        render: (_: unknown, record: Product) => (
          <Space>
            <Button
              onClick={() => {
                setEditingProduct(record);
                setUploadFile(null);
                form.setFieldsValue({
                  title: record.title,
                  customerId: record.customerId || undefined,
                  status: record.status,
                  costPrice: record.costPrice,
                  salePrice: record.salePrice,
                });
                setModalOpen(true);
              }}
            >
              Edit
            </Button>
            <Popconfirm title="Delete product" onConfirm={() => deleteMutation.mutate(record.id)}>
              <Button danger loading={deleteMutation.isPending}>Delete</Button>
            </Popconfirm>
          </Space>
        ),
      },
    ],
    [deleteMutation.isPending, form, statusMutation],
  );

  const existingCoverUrl = buildFileUrl(editingProduct?.coverFileId);
  const formPreviewUrl = uploadPreviewUrl || existingCoverUrl;

  return (
    <Card className="panel-card" title="Products / Books">
      <Space style={{ marginBottom: 16 }} wrap>
        <Input.Search
          placeholder="Search by title or customer instagram"
          allowClear
          onSearch={(value) => {
            setSearch(value);
            setPage(1);
          }}
          style={{ width: 280 }}
        />
        <Select
          placeholder="Status"
          allowClear
          value={statusFilter}
          style={{ width: 150 }}
          onChange={(value) => {
            setStatusFilter(value);
            setPage(1);
          }}
          options={[
            { label: 'PENDING', value: 'PENDING' },
            { label: 'SOLD', value: 'SOLD' },
          ]}
        />
        <Select
          placeholder="Customer"
          allowClear
          value={customerFilter}
          style={{ width: 220 }}
          onChange={(value) => {
            setCustomerFilter(value);
            setPage(1);
          }}
          options={customerOptions}
        />
        <Button
          type="primary"
          onClick={() => {
            setEditingProduct(null);
            setUploadFile(null);
            form.setFieldsValue({
              status: 'PENDING',
            });
            setModalOpen(true);
          }}
        >
          Add Product
        </Button>
      </Space>

      <Table
        rowKey="id"
        loading={productsQuery.isLoading}
        dataSource={productsQuery.data?.content || []}
        columns={columns}
        pagination={{
          current: page,
          pageSize: size,
          total: productsQuery.data?.totalElements,
          onChange: (nextPage, nextSize) => {
            setPage(nextPage);
            setSize(nextSize);
          },
        }}
        scroll={{ x: 1200 }}
      />

      <Modal
        title={editingProduct ? 'Edit Product' : 'Create Product'}
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          setEditingProduct(null);
          setUploadFile(null);
          form.resetFields();
        }}
        onOk={() => form.submit()}
        confirmLoading={saveMutation.isPending}
        width={700}
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ status: 'PENDING' }}
          onFinish={(values) => saveMutation.mutate(values)}
        >
          <Form.Item name="title" label="Title" rules={[{ required: true, message: 'Title is required' }]}>
            <Input />
          </Form.Item>

          <Space style={{ width: '100%' }} size={12}>
            <Form.Item
              style={{ flex: 1 }}
              name="costPrice"
              label="Cost Price (AZN)"
              rules={[{ required: true, message: 'Cost price is required' }]}
            >
              <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item
              style={{ flex: 1 }}
              name="salePrice"
              label="Sale Price (AZN)"
              rules={[{ required: true, message: 'Sale price is required' }]}
            >
              <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
            </Form.Item>
          </Space>

          <Space style={{ width: '100%' }} size={12}>
            <Form.Item style={{ flex: 1 }} name="status" label="Status" rules={[{ required: true }]}>
              <Select
                options={[
                  { label: 'PENDING', value: 'PENDING' },
                  { label: 'SOLD', value: 'SOLD' },
                ]}
              />
            </Form.Item>
            <Form.Item style={{ flex: 1 }} name="customerId" label="Customer (optional)">
              <Select allowClear options={customerOptions} placeholder="Select customer" />
            </Form.Item>
          </Space>

          <Form.Item
            label="Cover Upload"
            extra="Required. File is normalized to JPEG and stored in MongoDB GridFS."
            required
          >
            <Upload
              maxCount={1}
              beforeUpload={(file) => {
                setUploadFile(file);
                return false;
              }}
              onRemove={() => setUploadFile(null)}
              fileList={
                uploadFile
                  ? ([{ uid: uploadFile.name, name: uploadFile.name, status: 'done' }] as UploadFile[])
                  : []
              }
            >
              <Button>Select Image (jpg/png/webp)</Button>
            </Upload>
            {formPreviewUrl && (
              <div style={{ marginTop: 12 }}>
                <Image
                  src={formPreviewUrl}
                  alt={editingProduct?.title || 'Cover preview'}
                  width={150}
                  height={200}
                  style={{ objectFit: 'cover', borderRadius: 12 }}
                />
              </div>
            )}
          </Form.Item>
        </Form>
      </Modal>

      <Modal open={previewOpen} footer={null} onCancel={() => setPreviewOpen(false)} width={760}>
        {previewSrc ? (
          <img src={previewSrc} alt="Cover preview" style={{ width: '100%', maxHeight: '75vh', objectFit: 'contain' }} />
        ) : null}
      </Modal>
    </Card>
  );
}
