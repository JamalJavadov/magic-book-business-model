import { useQuery } from '@tanstack/react-query';
import { Card, Descriptions, Image, Skeleton, Tag, Typography } from 'antd';
import { useParams } from 'react-router-dom';
import { fetchProductById } from '../api/products';
import { buildFileUrl } from '../utils/files';
import { formatAZN, formatDate, formatDateTime } from '../utils/format';

export default function ProductDetailPage() {
  const { id } = useParams();

  const query = useQuery({
    queryKey: ['product-detail', id],
    queryFn: () => fetchProductById(id as string),
    enabled: Boolean(id),
  });

  if (query.isLoading || !query.data) {
    return <Skeleton active paragraph={{ rows: 8 }} />;
  }

  const product = query.data;
  const coverUrl = buildFileUrl(product.coverFileId);

  return (
    <Card className="panel-card">
      <Typography.Title level={4}>Product Detail</Typography.Title>
      {coverUrl && <Image src={coverUrl} width={180} style={{ marginBottom: 16 }} />}
      <Descriptions bordered column={1}>
        <Descriptions.Item label="Title">{product.title}</Descriptions.Item>
        <Descriptions.Item label="Customer">{product.customerInstagramName || '-'}</Descriptions.Item>
        <Descriptions.Item label="Status">
          <Tag className={product.status === 'SOLD' ? 'status-tag status-tag-solid' : 'status-tag status-tag-outline'}>
            {product.status}
          </Tag>
        </Descriptions.Item>
        <Descriptions.Item label="Sold At">{formatDate(product.soldAt || null)}</Descriptions.Item>
        <Descriptions.Item label="Cost Price">{formatAZN(product.costPrice)}</Descriptions.Item>
        <Descriptions.Item label="Sale Price">{formatAZN(product.salePrice)}</Descriptions.Item>
        <Descriptions.Item label="Profit">{formatAZN(product.profit)}</Descriptions.Item>
        <Descriptions.Item label="Created">{formatDateTime(product.createdAt)}</Descriptions.Item>
        <Descriptions.Item label="Updated">{formatDateTime(product.updatedAt)}</Descriptions.Item>
      </Descriptions>
    </Card>
  );
}
