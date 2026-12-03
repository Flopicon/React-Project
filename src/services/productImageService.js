import { API_BASE, ApiError } from './api'
import { getAdminToken } from './adminService'

const MAX_FILE_SIZE = 5 * 1024 * 1024

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
]

export function validateProductImage(file) {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error(
      'Only JPG, JPEG, PNG and WEBP images are allowed.'
    )
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error(
      'Image size must not exceed 5 MB.'
    )
  }
}

export function getProductImageUrl(image) {
  if (!image) return null

  if (/^https?:\/\//i.test(image)) {
    return image
  }

  if (image.startsWith('products/')) {
    const filename = image.split('/').pop()

    return `${API_BASE}/product-images/${encodeURIComponent(filename)}`
  }

  return null
}

export async function uploadProductImage(productId, file) {
  validateProductImage(file)

  const formData = new FormData()
  formData.append('image', file)

  const response = await fetch(
    `${API_BASE}/admin/products/${productId}/image`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${getAdminToken()}`,
      },
      body: formData,
    }
  )

  const result = await response.json().catch(() => null)

  if (!response.ok) {
    throw new ApiError(
      result?.message || 'Image upload failed.',
      response.status,
      result?.errors || {}
    )
  }

  return result.data
}