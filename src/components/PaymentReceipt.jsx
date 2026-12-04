
import { useEffect, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Image,
  Space,
  Tag,
  Typography,
} from 'antd'
import {
  EyeOutlined,
  DownloadOutlined,
  ReloadOutlined,
} from '@ant-design/icons'
import { orderApi } from '../services/adminService'

const { Text } = Typography

export default function PaymentReceipt({
  orderId,
  hasReceipt,
  submittedAt,
}) {
  const [receipt, setReceipt] = useState(null)
  const [requested, setRequested] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    if (!requested || !hasReceipt) return

    const controller = new AbortController()
    let active = true
    let objectUrl

    async function loadReceipt() {
      setLoading(true)
      setError(null)
      setReceipt(null)

      try {
        const blob = await orderApi.receipt(
          orderId,
          controller.signal
        )

        if (!active) return

        const extensions = {
          'image/jpeg': 'jpg',
          'image/png': 'png',
          'image/webp': 'webp',
        }

        const extension = extensions[blob.type]

        if (!extension) {
          throw new Error('Unsupported receipt image format.')
        }

        objectUrl = URL.createObjectURL(blob)

        setReceipt({
          url: objectUrl,
          filename: `receipt-${orderId}.${extension}`,
        })
      } catch (error) {
        if (active && error.name !== 'AbortError') {
          setError(error.message)
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadReceipt()

    return () => {
      active = false
      controller.abort()

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [orderId, hasReceipt, submittedAt, requested, revision])

  function downloadReceipt() {
    if (!receipt) return

    const link = document.createElement('a')
    link.href = receipt.url
    link.download = receipt.filename
    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  return (
    <Card
      title="Payment Receipt"
      extra={
        <Tag color={hasReceipt ? 'green' : 'default'}>
          {hasReceipt ? 'Submitted' : 'Not submitted'}
        </Tag>
      }
    >
      {!hasReceipt ? (
        <Text type="secondary">
          No payment receipt has been submitted.
        </Text>
      ) : (
        <Space
          direction="vertical"
          size={16}
          style={{ width: '100%' }}
        >
          <Space wrap>
            <Button
              icon={<EyeOutlined />}
              loading={loading}
              onClick={() => setRequested(true)}
              disabled={Boolean(receipt)}
            >
              View Receipt
            </Button>

            <Button
              icon={<DownloadOutlined />}
              disabled={!receipt || loading}
              onClick={downloadReceipt}
            >
              Download
            </Button>

            {requested && (
              <Button
                icon={<ReloadOutlined />}
                disabled={loading}
                onClick={() =>
                  setRevision(previous => previous + 1)
                }
              >
                Reload
              </Button>
            )}
          </Space>

          {error && (
            <Alert
              type="error"
              showIcon
              message="Unable to load receipt"
              description={error}
            />
          )}

          {receipt && (
            <div style={{ textAlign: 'center' }}>
              <Image
                src={receipt.url}
                alt={`Payment receipt for order ${orderId}`}
                style={{
                  maxWidth: '100%',
                  maxHeight: 420,
                  objectFit: 'contain',
                }}
              />

              <div style={{ marginTop: 8 }}>
                <Text type="secondary">
                  Click the image to enlarge.
                </Text>
              </div>
            </div>
          )}
        </Space>
      )}
    </Card>
  )
}
