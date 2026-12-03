import { useEffect, useState } from 'react'

import {
  App,
  Button,
  Image,
  Space,
  Upload,
  Typography,
} from 'antd'

import {
  UploadOutlined,
  DeleteOutlined,
} from '@ant-design/icons'

import {
  validateProductImage,
  getProductImageUrl,
} from '../services/productImageService'

const { Text } = Typography

function ProductImageUpload({
  currentImage,
  file,
  onChange,
  disabled = false,
}) {
  const { message } = App.useApp()
  const [previewUrl, setPreviewUrl] = useState(null)

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null)
      return
    }

    const url = URL.createObjectURL(file)

    setPreviewUrl(url)

    return () => URL.revokeObjectURL(url)
  }, [file])

  function beforeUpload(selectedFile) {
    try {
      validateProductImage(selectedFile)
      onChange(selectedFile)

      return false
    } catch (error) {
      message.error(error.message)

      return Upload.LIST_IGNORE
    }
  }

  const imageUrl =
    previewUrl || getProductImageUrl(currentImage)

  return (
    <Space
      vertical
      size={12}
      style={{ width: '100%' }}
    >
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt="Product preview"
          width={160}
          height={160}
          style={{
            objectFit: 'contain',
            borderRadius: 8,
            border: '1px solid #e5e7eb',
            background: '#fafafa',
          }}
        />
      ) : (
        <div
          style={{
            width: 160,
            height: 160,
            display: 'grid',
            placeItems: 'center',
            border: '1px dashed #d9d9d9',
            borderRadius: 8,
            background: '#fafafa',
          }}
        >
          <Text type="secondary">No image</Text>
        </div>
      )}

      <Space wrap>
        <Upload
          accept=".jpg,.jpeg,.png,.webp"
          beforeUpload={beforeUpload}
          showUploadList={false}
          maxCount={1}
          disabled={disabled}
        >
          <Button
            icon={<UploadOutlined />}
            disabled={disabled}
          >
            {imageUrl ? 'Change Image' : 'Select Image'}
          </Button>
        </Upload>

        {file && (
          <Button
            danger
            icon={<DeleteOutlined />}
            disabled={disabled}
            onClick={() => onChange(null)}
          >
            Undo Selection
          </Button>
        )}
      </Space>

      {file && (
        <Text type="secondary">
          Selected: {file.name}
        </Text>
      )}

      <Text type="secondary" style={{ fontSize: 12 }}>
        JPG, JPEG, PNG or WEBP. Maximum 5 MB.
      </Text>
    </Space>
  )
}

export default ProductImageUpload