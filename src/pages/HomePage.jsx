import { useEffect, useState } from 'react'
import {
  Alert,
  Card,
  Col,
  Row,
  Statistic,
  Spin,
  Typography,
} from 'antd'

import {
  AppstoreOutlined,
  ShoppingCartOutlined,
  DollarOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons'

import {
  fetchAllPages,
} from '../services/adminService'

const { Title, Text } = Typography

function HomePage() {
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let active = true

    async function loadDashboard() {
      try {
        const result = await Promise.all([
          fetchAllPages('/admin/products', 'per_page'),
          fetchAllPages('/orders', 'limit'),
          fetchAllPages('/payment'),
        ])

        if (!active) return

        setProducts(result[0])
        setOrders(result[1])
        setPayments(result[2])
      } catch (error) {
        if (active) setError(error.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadDashboard()

    return () => {
      active = false
    }
  }, [])

  const activeProducts = products.filter(
    (product) => product.is_active
  )

  const inStock = activeProducts.filter(
    (product) => Number(product.stock) > 0
  ).length

  const outOfStock = activeProducts.filter(
    (product) => Number(product.stock) === 0
  ).length

  const pendingOrders = orders.filter(
    (order) => order.status === 'pending'
  ).length

  const paidAmount = payments
    .filter((payment) => payment.payment_status === 'paid')
    .reduce(
      (sum, payment) => sum + Number(payment.total_amount),
      0
    )

  const awaitingVerification = payments.filter(
    (payment) =>
      payment.payment_method === 'qr' &&
      payment.payment_status === 'pending' &&
      payment.payment_submitted_at
  ).length

  const statistics = [
    {
      title: 'Active Products',
      value: activeProducts.length,
      icon: <AppstoreOutlined />,
    },
    {
      title: 'Total Orders',
      value: orders.length,
      icon: <ShoppingCartOutlined />,
    },
    {
      title: 'Pending Orders',
      value: pendingOrders,
      icon: <ClockCircleOutlined />,
    },
    {
      title: 'Products In Stock',
      value: inStock,
      icon: <CheckCircleOutlined />,
    },
    {
      title: 'Out of Stock',
      value: outOfStock,
      icon: <WarningOutlined />,
    },
    {
      title: 'Recorded Paid Amount',
      value: paidAmount,
      prefix: '$',
      precision: 2,
      icon: <DollarOutlined />,
    },
    {
      title: 'Awaiting QR Verification',
      value: awaitingVerification,
      icon: <ClockCircleOutlined />,
    },
  ]

  return (
    <section className="home-page">
      <Title level={2}>Dashboard</Title>

      <Text type="secondary">
        Monitor Prettier's inventory, orders and payments.
      </Text>

      {error ? (
        <Alert
          style={{ marginTop: 24 }}
          type="error"
          showIcon
          message="Unable to load dashboard"
          description={error}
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
                  <div style={{
                    fontSize: 24,
                    color: '#1677ff',
                    marginBottom: 12,
                  }}>
                    {stat.icon}
                  </div>

                  <Statistic
                    title={stat.title}
                    value={loading ? '—' : stat.value}
                    prefix={stat.prefix}
                    precision={stat.precision}
                  />
                </Card>
              </Col>
            ))}
          </Row>
        </Spin>
      )}
    </section>
  )
}

export default HomePage