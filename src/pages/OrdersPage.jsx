import { useEffect, useState } from 'react'
import {
  App,
  Alert,
  Button,
  Card,
  Descriptions,
  Divider,
  Form,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd'

import {
  EyeOutlined,
  ReloadOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  DollarOutlined,
  ArrowRightOutlined,
} from '@ant-design/icons'

import { orderApi } from '../services/adminService'

const { Title, Text } = Typography

const ORDER_STATUS = {
  pending: { label: 'Pending', color: 'orange' },
  confirmed: { label: 'Confirmed', color: 'blue' },
  processing: { label: 'Processing', color: 'cyan' },
  out_for_delivery: { label: 'Out for Delivery', color: 'purple' },
  delivered: { label: 'Delivered', color: 'green' },
  cancelled: { label: 'Cancelled', color: 'red' },
}

const PAYMENT_STATUS = {
  pending: { label: 'Pending', color: 'orange' },
  paid: { label: 'Paid', color: 'green' },
  failed: { label: 'Failed', color: 'red' },
  cancelled: { label: 'Cancelled', color: 'default' },
  refunded: { label: 'Refunded', color: 'purple' },
}

const NEXT_STATUS = {
  pending: 'confirmed',
  confirmed: 'processing',
  processing: 'out_for_delivery',
  out_for_delivery: 'delivered',
}

const money = (value) =>
  `$${Number(value ?? 0).toFixed(2)}`

function formatDate(value) {
  if (!value) return '—'

  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString()
}

function StatusTag({ value, statuses }) {
  const status = statuses[value]

  return (
    <Tag color={status?.color || 'default'}>
      {status?.label || value || 'Unknown'}
    </Tag>
  )
}

function OrdersPage() {
  const { message } = App.useApp()
  const [paymentForm] = Form.useForm()

  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)

  const [selectedOrder, setSelectedOrder] = useState(null)
  const [verificationOpen, setVerificationOpen] = useState(false)

  const [statusFilter, setStatusFilter] = useState()
  const [error, setError] = useState(null)
  const [revision, setRevision] = useState(0)

  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  })

  const [sorting, setSorting] = useState({
    field: 'id',
    order: 'descend',
  })

  useEffect(() => {
    let active = true

    async function loadOrders() {
      setLoading(true)
      setError(null)

      try {
        const result = await orderApi.list({
          page: pagination.current,
          limit: pagination.pageSize,
          search: statusFilter,
          sortBy: sorting.field,
          sortDir:
            sorting.order === 'ascend' ? 'asc' : 'desc',
        })

        if (!active) return

        setOrders(result.data || [])

        setPagination((previous) => ({
          ...previous,
          total: result.total ?? 0,
        }))
      } catch (error) {
        if (active) {
          setError(error.message)
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadOrders()

    return () => {
      active = false
    }
  }, [
    pagination.current,
    pagination.pageSize,
    statusFilter,
    sorting,
    revision,
  ])

  function refresh() {
    setRevision((previous) => previous + 1)
  }

  async function openOrder(order) {
    setSelectedOrder(order)
    setDetailLoading(true)

    try {
      const result = await orderApi.show(order.id)
      setSelectedOrder(result.data)
    } catch (error) {
      message.error(error.message)
      setSelectedOrder(null)
    } finally {
      setDetailLoading(false)
    }
  }

  async function performAction(action, successMessage) {
    if (actionLoading) return false

    setActionLoading(true)

    try {
      const result = await action()

      message.success(
        result?.message || successMessage
      )

      if (result?.data) {
        setSelectedOrder(result.data)
      }

      refresh()
      return true
    } catch (error) {
      message.error(error.message)
      return false
    } finally {
      setActionLoading(false)
    }
  }

  function openVerification() {
    paymentForm.resetFields()
    setVerificationOpen(true)
  }

  async function verifyPayment(values) {
    if (!selectedOrder) return

    const success = await performAction(
      () =>
        orderApi.verifyPayment(
          selectedOrder.id,
          values.received_amount
        ),
      'Payment verified successfully'
    )

    if (success) {
      setVerificationOpen(false)
      paymentForm.resetFields()
    }
  }

  async function rejectPayment() {
    await performAction(
      () => orderApi.rejectPayment(selectedOrder.id),
      'Payment rejected'
    )
  }

  async function advanceOrder() {
    const nextStatus = NEXT_STATUS[selectedOrder?.status]

    if (!nextStatus) return

    await performAction(
      () =>
        orderApi.updateStatus(
          selectedOrder.id,
          nextStatus
        ),
      'Order status updated'
    )
  }

  async function cancelOrder() {
    await performAction(
      () => orderApi.cancel(selectedOrder.id),
      'Order cancelled'
    )
  }

  async function refundPayment() {
    await performAction(
      () => orderApi.refund(selectedOrder.id),
      'Refund recorded successfully'
    )
  }

  const payment = selectedOrder?.payments
  const address = selectedOrder?.delivery_address
  const nextStatus = NEXT_STATUS[selectedOrder?.status]

  const isQR = payment?.payment_method === 'qr'
  const isCOD = payment?.payment_method === 'cod'

  const awaitingVerification =
    isQR &&
    payment?.payment_status === 'pending' &&
    Boolean(payment?.payment_submitted_at)

  const canVerify =
    selectedOrder?.status === 'pending' &&
    awaitingVerification

  const canAdvance =
    Boolean(nextStatus) &&
    (
      (
        isQR &&
        payment?.payment_status === 'paid'
      ) ||
      (
        isCOD &&
        ['pending', 'paid'].includes(
          payment?.payment_status
        )
      )
    )

  const canCancel =
    ['pending', 'confirmed', 'processing'].includes(
      selectedOrder?.status
    ) &&
    !awaitingVerification

  const canRefund =
    selectedOrder?.status === 'cancelled' &&
    payment?.payment_status === 'paid'

  const columns = [
    {
      title: 'Order ID',
      dataIndex: 'id',
      key: 'id',
      sorter: true,
      width: 100,
      render: (id) => `#${id}`,
    },
    {
      title: 'Customer',
      key: 'customer',
      render: (_, order) =>
        order.users?.name || `User #${order.user_id}`,
    },
    {
      title: 'Ordered At',
      dataIndex: 'ordered_at',
      key: 'ordered_at',
      sorter: true,
      render: formatDate,
    },
    {
      title: 'Total',
      dataIndex: 'total_amount',
      key: 'total_amount',
      sorter: true,
      render: money,
    },
    {
      title: 'Method',
      key: 'method',
      render: (_, order) => {
        const method = order.payments?.payment_method

        return (
          <Tag color={method === 'qr' ? 'blue' : 'default'}>
            {method?.toUpperCase() || '—'}
          </Tag>
        )
      },
    },
    {
      title: 'Payment',
      key: 'payment',
      render: (_, order) => {
        const payment = order.payments

        if (
          payment?.payment_method === 'qr' &&
          payment?.payment_status === 'pending' &&
          payment?.payment_submitted_at
        ) {
          return (
            <Tag color="gold">
              Awaiting Verification
            </Tag>
          )
        }

        return (
          <StatusTag
            value={payment?.payment_status}
            statuses={PAYMENT_STATUS}
          />
        )
      },
    },
    {
      title: 'Order Status',
      dataIndex: 'status',
      key: 'status',
      sorter: true,
      render: (status) => (
        <StatusTag
          value={status}
          statuses={ORDER_STATUS}
        />
      ),
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, order) => (
        <Button
          type="link"
          icon={<EyeOutlined />}
          onClick={() => openOrder(order)}
        >
          Manage
        </Button>
      ),
    },
  ]

  const itemColumns = [
    {
      title: 'Product',
      dataIndex: 'product_name',
      key: 'product_name',
    },
    {
      title: 'Price',
      dataIndex: 'price',
      render: money,
    },
    {
      title: 'Quantity',
      dataIndex: 'quantity',
    },
    {
      title: 'Subtotal',
      render: (_, item) =>
        money(
          Number(item.price) * Number(item.quantity)
        ),
    },
  ]

  return (
    <div style={{ padding: 24 }}>
      <Title level={2}>Orders & Payments</Title>

      <Text type="secondary">
        Manage customer orders, payments and delivery.
      </Text>

      <div style={{ margin: '24px 0' }}>
        <Space wrap>
          <Select
            allowClear
            placeholder="All order statuses"
            value={statusFilter}
            style={{ width: 220 }}
            options={Object.entries(ORDER_STATUS).map(
              ([value, status]) => ({
                value,
                label: status.label,
              })
            )}
            onChange={(value) => {
              setStatusFilter(value)

              setPagination((previous) => ({
                ...previous,
                current: 1,
              }))
            }}
          />

          <Button
            icon={<ReloadOutlined />}
            onClick={refresh}
          >
            Refresh
          </Button>

          <Text type="secondary">
            {pagination.total} orders
          </Text>
        </Space>
      </div>

      {error && (
        <Alert
          type="error"
          showIcon
          message="Unable to load orders"
          description={error}
          style={{ marginBottom: 16 }}
        />
      )}

      <Table
        rowKey="id"
        columns={columns}
        dataSource={orders}
        loading={loading}
        scroll={{ x: 1150 }}
        pagination={{
          ...pagination,
          showSizeChanger: true,
          pageSizeOptions: [5, 10, 20, 50, 100],
        }}
        onChange={(page, _, sorter) => {
          const allowedFields = [
            'id',
            'ordered_at',
            'total_amount',
            'status',
            'created_at',
            'updated_at',
          ]

          setPagination({
            current: page.current,
            pageSize: page.pageSize,
            total: page.total,
          })

          setSorting({
            field: allowedFields.includes(sorter.field)
              ? sorter.field
              : 'id',
            order: sorter.order || 'descend',
          })
        }}
      />

      {/* Order Management Modal */}
      <Modal
        title={`Manage Order #${selectedOrder?.id || ''}`}
        open={Boolean(selectedOrder)}
        width={900}
        loading={detailLoading}
        footer={null}
        closable={!actionLoading}
        maskClosable={!actionLoading}
        onCancel={() => {
          if (!actionLoading) {
            setSelectedOrder(null)
          }
        }}
      >
        {selectedOrder && (
          <Space
            direction="vertical"
            size={20}
            style={{ width: '100%' }}
          >
            {/* Order Information */}
            <Descriptions
              title="Order Information"
              bordered
              column={{ xs: 1, sm: 2 }}
            >
              <Descriptions.Item label="Order ID">
                #{selectedOrder.id}
              </Descriptions.Item>

              <Descriptions.Item label="Customer">
                {selectedOrder.users?.name ||
                  `User #${selectedOrder.user_id}`}
              </Descriptions.Item>

              <Descriptions.Item label="Email">
                {selectedOrder.users?.email || '—'}
              </Descriptions.Item>

              <Descriptions.Item label="Ordered At">
                {formatDate(selectedOrder.ordered_at)}
              </Descriptions.Item>

              <Descriptions.Item label="Order Status">
                <StatusTag
                  value={selectedOrder.status}
                  statuses={ORDER_STATUS}
                />
              </Descriptions.Item>

              <Descriptions.Item label="Payment Method">
                {payment?.payment_method?.toUpperCase() ||
                  '—'}
              </Descriptions.Item>
            </Descriptions>

            {/* Delivery Address */}
            <Descriptions
              title="Delivery Address"
              bordered
              column={{ xs: 1, sm: 2 }}
            >
              <Descriptions.Item label="Recipient">
                {address?.recipient_name || '—'}
              </Descriptions.Item>

              <Descriptions.Item label="Phone">
                {address?.phone || '—'}
              </Descriptions.Item>

              <Descriptions.Item label="Address" span={2}>
                {address?.address_line || '—'}
              </Descriptions.Item>

              <Descriptions.Item label="City">
                {address?.city || '—'}
              </Descriptions.Item>

              <Descriptions.Item label="Province">
                {address?.province || '—'}
              </Descriptions.Item>

              <Descriptions.Item label="Postal Code">
                {address?.postal_code || '—'}
              </Descriptions.Item>
            </Descriptions>

            {/* Purchased Products */}
            <Card title="Purchased Products">
              <Table
                rowKey="id"
                columns={itemColumns}
                dataSource={
                  selectedOrder.order_items || []
                }
                pagination={false}
                size="small"
                scroll={{ x: 450 }}
              />

              <Divider />

              <Descriptions column={1}>
                <Descriptions.Item label="Subtotal">
                  {money(selectedOrder.subtotal)}
                </Descriptions.Item>

                <Descriptions.Item label="Delivery Fee">
                  {money(selectedOrder.delivery_fee)}
                </Descriptions.Item>

                <Descriptions.Item label="Total Amount">
                  <Text strong>
                    {money(selectedOrder.total_amount)}
                  </Text>
                </Descriptions.Item>
              </Descriptions>
            </Card>

            {/* Payment Information */}
            <Descriptions
              title="Payment Information"
              bordered
              column={{ xs: 1, sm: 2 }}
            >
              <Descriptions.Item label="Status">
                <StatusTag
                  value={payment?.payment_status}
                  statuses={PAYMENT_STATUS}
                />
              </Descriptions.Item>

              <Descriptions.Item label="Amount">
                {money(payment?.total_amount)}
              </Descriptions.Item>

              <Descriptions.Item label="Submitted At">
                {formatDate(
                  payment?.payment_submitted_at
                )}
              </Descriptions.Item>

              <Descriptions.Item label="Paid At">
                {formatDate(payment?.paid_at)}
              </Descriptions.Item>

              <Descriptions.Item label="Expires At">
                {formatDate(payment?.expires_at)}
              </Descriptions.Item>

              <Descriptions.Item label="Refunded At">
                {formatDate(payment?.refunded_at)}
              </Descriptions.Item>
            </Descriptions>

            {/* Payment Instructions */}
            {awaitingVerification && (
              <Alert
                type="warning"
                showIcon
                message="QR payment awaiting verification"
                description="Check the actual bank transaction before confirming that payment has been received."
              />
            )}

            {isCOD &&
              selectedOrder.status === 'processing' && (
                <Alert
                  type="info"
                  showIcon
                  message="Cash on delivery"
                  description="Confirm that the driver has paid the store before marking this order as out for delivery."
                />
              )}

            {canRefund && (
              <Alert
                type="warning"
                showIcon
                message="Refund required"
                description="Return the money to the customer before recording the refund here."
              />
            )}

            {/* Management Actions */}
            <Card title="Available Actions">
              <Space wrap>
                {canVerify && (
                  <>
                    <Button
                      type="primary"
                      icon={<CheckCircleOutlined />}
                      disabled={actionLoading}
                      onClick={openVerification}
                    >
                      Verify Payment
                    </Button>

                    <Popconfirm
                      title="Reject this payment?"
                      description="The customer will need to submit payment again."
                      onConfirm={rejectPayment}
                    >
                      <Button
                        danger
                        icon={<CloseCircleOutlined />}
                        disabled={actionLoading}
                      >
                        Reject Payment
                      </Button>
                    </Popconfirm>
                  </>
                )}

                {canAdvance && (
                  <Popconfirm
                    title={`Mark as ${ORDER_STATUS[nextStatus]?.label}?`}
                    description={
                      isCOD &&
                      nextStatus === 'out_for_delivery'
                        ? 'Confirm that the driver has paid the store.'
                        : 'Update this order to the next status.'
                    }
                    onConfirm={advanceOrder}
                  >
                    <Button
                      type="primary"
                      icon={<ArrowRightOutlined />}
                      loading={actionLoading}
                    >
                      Mark as {
                        ORDER_STATUS[nextStatus]?.label
                      }
                    </Button>
                  </Popconfirm>
                )}

                {canCancel && (
                  <Popconfirm
                    title="Cancel this order?"
                    description="Reserved product stock will be restored."
                    okText="Cancel Order"
                    cancelText="Keep Order"
                    okButtonProps={{ danger: true }}
                    onConfirm={cancelOrder}
                  >
                    <Button
                      danger
                      icon={<CloseCircleOutlined />}
                      disabled={actionLoading}
                    >
                      Cancel Order
                    </Button>
                  </Popconfirm>
                )}

                {canRefund && (
                  <Popconfirm
                    title="Confirm refund?"
                    description="Only continue if the money has already been returned to the customer."
                    okText="Confirm Refund"
                    onConfirm={refundPayment}
                  >
                    <Button
                      icon={<DollarOutlined />}
                      disabled={actionLoading}
                    >
                      Record Refund
                    </Button>
                  </Popconfirm>
                )}

                {!canVerify &&
                  !canAdvance &&
                  !canCancel &&
                  !canRefund && (
                    <Text type="secondary">
                      No actions available for this order.
                    </Text>
                  )}
              </Space>
            </Card>
          </Space>
        )}
      </Modal>

      {/* QR Verification Modal */}
      <Modal
        title="Verify QR Payment"
        open={verificationOpen}
        onCancel={() => {
          if (!actionLoading) {
            setVerificationOpen(false)
          }
        }}
        onOk={() => paymentForm.submit()}
        confirmLoading={actionLoading}
        okText="Confirm Payment"
        closable={!actionLoading}
        maskClosable={!actionLoading}
      >
        <Alert
          type="warning"
          showIcon
          message="Manual payment verification"
          description="Enter the actual amount received in the bank account."
          style={{ marginBottom: 20 }}
        />

        <Descriptions column={1}>
          <Descriptions.Item label="Order">
            #{selectedOrder?.id}
          </Descriptions.Item>

          <Descriptions.Item label="Expected Amount">
            {money(selectedOrder?.total_amount)}
          </Descriptions.Item>
        </Descriptions>

        <Form
          form={paymentForm}
          layout="vertical"
          onFinish={verifyPayment}
        >
          <Form.Item
            name="received_amount"
            label="Actual Received Amount ($)"
            rules={[
              {
                required: true,
                message: 'Enter the received amount',
              },
              {
                validator: (_, value) => {
                  if (
                    value === undefined ||
                    value === null ||
                    value === ''
                  ) {
                    return Promise.resolve()
                  }

                  const expected = Math.round(
                    Number(selectedOrder?.total_amount) * 100
                  )

                  const received = Math.round(
                    Number(value) * 100
                  )

                  if (expected === received) {
                    return Promise.resolve()
                  }

                  return Promise.reject(
                    new Error(
                      'Received amount must match the order total'
                    )
                  )
                },
              },
            ]}
          >
            <InputNumber
              min={0}
              precision={2}
              stringMode
              placeholder="0.00"
              style={{ width: '100%' }}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default OrdersPage