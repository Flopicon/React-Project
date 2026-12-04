import { useEffect, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Col,
  Row,
  Statistic,
  Spin,
  Typography,
  Table,
  Tag,
  Space,
} from 'antd'

import {
  AppstoreOutlined,
  ShoppingCartOutlined,
  DollarOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  ClockCircleOutlined,
  ReloadOutlined,
} from '@ant-design/icons'

import { Link } from 'react-router'
import { dashboardApi } from '../services/adminService'

const { Title, Text } = Typography

const statusColors = {
  pending: 'orange',
  confirmed: 'blue',
  processing: 'cyan',
  out_for_delivery: 'purple',
  delivered: 'green',
  cancelled: 'red',
  paid: 'green',
  failed: 'red',
  refunded: 'default',
}

function formatStatus(status) {
  return status
    ? status.replaceAll('_', ' ').toUpperCase()
    : 'N/A'
}

function formatMoney(amount) {
  return `$${Number(amount ?? 0).toFixed(2)}`
}

function formatDate(value) {
  if (!value) return '-'

  return new Date(value).toLocaleString('en-GB', {
    timeZone: 'Asia/Phnom_Penh',
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function HomePage() {
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadDashboard() {
      setLoading(true)
      setError(null)

      try {
        const response = await dashboardApi.get(
          controller.signal
        )

        if (!response?.data?.statistics) {
          throw new Error('Invalid dashboard response.')
        }

        if (!controller.signal.aborted) {
          setDashboard(response.data)
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error.message)
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadDashboard()

    return () => controller.abort()
  }, [revision])

  const stats = dashboard?.statistics ?? {}

  const statistics = [
    {
      title: 'Active Products',
      value: stats.active_products,
      icon: <AppstoreOutlined />,
    },
    {
      title: 'Total Orders',
      value: stats.total_orders,
      icon: <ShoppingCartOutlined />,
    },
    {
      title: 'Pending Orders',
      value: stats.pending_orders,
      icon: <ClockCircleOutlined />,
    },
    {
      title: 'Products In Stock',
      value: stats.in_stock,
      icon: <CheckCircleOutlined />,
    },
    {
      title: 'Out of Stock',
      value: stats.out_of_stock,
      icon: <WarningOutlined />,
    },
    {
      title: 'Recorded Paid Amount',
      value: stats.recorded_paid_amount,
      prefix: '$',
      precision: 2,
      icon: <DollarOutlined />,
    },
    {
      title: 'Awaiting QR Verification',
      value: stats.awaiting_qr_verification,
      icon: <ClockCircleOutlined />,
    },
    {
      title: "Today's Sales",
      value: stats.today_sales,
      prefix: '$',
      precision: 2,
      icon: <DollarOutlined />,
    },
    {
      title: 'Low-stock Products',
      value: stats.low_stock,
      icon: <WarningOutlined />,
    },
  ]

  const orderColumns = [
    {
      title: 'Order',
      dataIndex: 'id',
      render: (id) => `#${id}`,
    },
    {
      title: 'Total',
      dataIndex: 'total_amount',
      render: formatMoney,
    },
    {
      title: 'Order Status',
      dataIndex: 'status',
      render: (status) => (
        <Tag color={statusColors[status]}>
          {formatStatus(status)}
        </Tag>
      ),
    },
    {
      title: 'Payment',
      render: (_, order) => {
        const status = order.payments?.payment_status

        return (
          <Tag color={statusColors[status]}>
            {formatStatus(status)}
          </Tag>
        )
      },
    },
    {
      title: 'Ordered At',
      dataIndex: 'ordered_at',
      render: formatDate,
    },
  ]

  const stockColumns = [
    {
      title: 'Product',
      dataIndex: 'name',
    },
    {
      title: 'Stock',
      dataIndex: 'stock',
      render: (stock) => (
        <Tag color="orange">{stock} left</Tag>
      ),
    },
    {
      title: 'Price',
      dataIndex: 'price',
      render: formatMoney,
    },
  ]

  return (
    <section className="home-page">
      <Row
        justify="space-between"
        align="middle"
        gutter={[16, 16]}
      >
        <Col>
          <Title level={2}>Dashboard</Title>

          <Text type="secondary">
            Monitor Prettier's inventory, orders and payments.
          </Text>
        </Col>

        <Col>
          <Button
            icon={<ReloadOutlined />}
            loading={loading}
            onClick={() => setRevision((value) => value + 1)}
          >
            Refresh
          </Button>
        </Col>
      </Row>

      {error ? (
        <Alert
          style={{ marginTop: 24 }}
          type="error"
          showIcon
          message="Unable to load dashboard"
          description={error}
          action={
            <Button
              size="small"
              onClick={() => setRevision((value) => value + 1)}
            >
              Retry
            </Button>
          }
        />
      ) : (
        <Spin spinning={loading}>
          <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
            {statistics.map((stat) => (
              <Col
                key={stat.title}
                xs={24}
                sm={12}
                lg={8}
                xl={6}
              >
                <Card>
                  <div
                    style={{
                      fontSize: 24,
                      color: '#1677ff',
                      marginBottom: 12,
                    }}
                  >
                    {stat.icon}
                  </div>

                  <Statistic
                    title={stat.title}
                    value={
                      stat.value == null
                        ? '-'
                        : Number(stat.value)
                    }
                    prefix={stat.prefix}
                    precision={stat.precision}
                  />
                </Card>
              </Col>
            ))}
          </Row>

          {dashboard && (
            <Space
              direction="vertical"
              size={24}
              style={{
                width: '100%',
                marginTop: 24,
              }}
            >
              <Card
                title="Recent Orders"
                extra={
                  <Link to="/admin/orders">
                    View all orders
                  </Link>
                }
              >
                <Table
                  rowKey="id"
                  columns={orderColumns}
                  dataSource={dashboard.recent_orders ?? []}
                  pagination={false}
                  scroll={{ x: 650 }}
                  size="middle"
                />
              </Card>

              <Card
                title="Low-stock Alerts"
                extra={
                  <Link to="/admin/products">
                    Manage products
                  </Link>
                }
              >
                <Text type="secondary">
                  Active products with 1 to{' '}
                  {dashboard.low_stock_threshold} units remaining.
                </Text>

                <Table
                  style={{ marginTop: 16 }}
                  rowKey="id"
                  columns={stockColumns}
                  dataSource={
                    dashboard.low_stock_products ?? []
                  }
                  pagination={false}
                  scroll={{ x: 400 }}
                  size="middle"
                  locale={{
                    emptyText: 'No low-stock products.',
                  }}
                />
              </Card>
            </Space>
          )}
        </Spin>
      )}
    </section>
  )
}

export default HomePage