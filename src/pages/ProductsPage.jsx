
import { useEffect, useState } from 'react'

import {
  App,
  Alert,
  Button,
  Descriptions,
  Form,
  Image,
  Input,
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
  PlusOutlined,
  EditOutlined,
  EyeOutlined,
  InboxOutlined,
  ReloadOutlined,
  PictureOutlined,
} from '@ant-design/icons'

import {
  productApi,
  fetchProductOptions,
} from '../services/adminService'

import {
  getProductImageUrl,
  uploadProductImage,
} from '../services/productImageService'

import ProductImageUpload from '../components/ProductImageUpload'

const { Title } = Typography

function ProductThumbnail({ image, name, size = 52 }) {
  const imageUrl = getProductImageUrl(image)

  if (!imageUrl) {
    return (
      <div
        style={{
          width: size,
          height: size,
          display: 'grid',
          placeItems: 'center',
          background: '#f5f5f5',
          border: '1px solid #e5e7eb',
          borderRadius: 8,
          color: '#bfbfbf',
        }}
      >
        <PictureOutlined
          style={{ fontSize: size > 100 ? 40 : 22 }}
        />
      </div>
    )
  }

  return (
    <Image
      src={imageUrl}
      alt={name || 'Product image'}
      width={size}
      height={size}
      style={{
        objectFit: 'contain',
        borderRadius: 8,
        background: '#fafafa',
        border: '1px solid #e5e7eb',
      }}
    />
  )
}

function ProductsPage() {
  const { message } = App.useApp()
  const [form] = Form.useForm()

  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [editing, setEditing] = useState(null)
  const [selected, setSelected] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)

  const [imageFile, setImageFile] = useState(null)
  const [imageError, setImageError] = useState(null)

  const [options, setOptions] = useState({
    categories: [],
    brands: [],
    skinTypes: [],
    skinConcerns: [],
  })

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState()
  const [active, setActive] = useState()

  const [sorter, setSorter] = useState({
    field: 'id',
    order: 'descend',
  })

  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  })

  const [revision, setRevision] = useState(0)

  useEffect(() => {
    fetchProductOptions()
      .then(setOptions)
      .catch((error) => message.error(error.message))
  }, [])

  useEffect(() => {
    let current = true

    async function load() {
      setLoading(true)

      try {
        const response = await productApi.list({
          page: pagination.current,
          per_page: pagination.pageSize,
          search: search.trim(),
          category_id: category,
          is_active: active,
          sortBy: sorter.field || 'id',
          sortDir:
            sorter.order === 'ascend' ? 'asc' : 'desc',
        })

        if (!current) return

        setProducts(response.data || [])

        setPagination((previous) => ({
          ...previous,
          total: response.total ?? 0,
        }))
      } catch (error) {
        if (current) {
          message.error(error.message)
        }
      } finally {
        if (current) {
          setLoading(false)
        }
      }
    }

    const timer = setTimeout(load, 300)

    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [
    pagination.current,
    pagination.pageSize,
    search,
    category,
    active,
    sorter,
    revision,
  ])

  function refresh() {
    setRevision((previous) => previous + 1)
  }

  function resetPage() {
    setPagination((previous) => ({
      ...previous,
      current: 1,
    }))
  }

  function openCreate() {
    setEditing(null)
    setImageFile(null)
    setImageError(null)

    form.resetFields()

    form.setFieldsValue({
      stock: 0,
      price: '0.00',
      skin_type_ids: [],
      skin_concern_ids: [],
    })

    setModalOpen(true)
  }

  function openEdit(product) {
    setEditing(product)
    setImageFile(null)
    setImageError(null)

    form.resetFields()

    form.setFieldsValue({
      name: product.name,
      price: product.price,
      stock: product.stock,
      category_id: product.category_id,
      brand_id: product.brand_id,
      description: product.description,
      size_value: product.size_value,
      size_unit: product.size_unit,
      ingredients: product.ingredients,
      how_to_use: product.how_to_use,

      skin_type_ids: (
        product.skin_types || []
      ).map((item) => item.id),

      skin_concern_ids: (
        product.skin_concerns || []
      ).map((item) => item.id),
    })

    setModalOpen(true)
  }

  function closeModal() {
    if (submitting) return

    setModalOpen(false)
    setEditing(null)
    setImageFile(null)
    setImageError(null)

    form.resetFields()
  }

  function handleImageChange(file) {
    setImageFile(file)
    setImageError(null)
  }

  async function saveProduct(values) {
    if (submitting) return

    setSubmitting(true)
    setImageError(null)

    const isEditing = Boolean(editing)

    try {
      const payload = {
        name: values.name.trim(),
        category_id: values.category_id,
        brand_id: values.brand_id,
        price: values.price,
        stock: values.stock,

        description: values.description || null,
        ingredients: values.ingredients || null,
        how_to_use: values.how_to_use || null,

        size_value: values.size_value ?? null,
        size_unit: values.size_unit || null,

        skin_type_ids: values.skin_type_ids || [],
        skin_concern_ids: values.skin_concern_ids || [],
      }

      let savedProduct

      if (editing) {
        savedProduct = await productApi.update(
          editing.id,
          payload
        )
      } else {
        savedProduct = await productApi.create(payload)
      }

      if (!savedProduct?.id) {
        throw new Error(
          'Invalid product response from the server.'
        )
      }

      // Keep the saved product ID so retrying an image
      // upload cannot create a duplicate product.
      setEditing(savedProduct)

      if (imageFile) {
        try {
          const imageResult = await uploadProductImage(
            savedProduct.id,
            imageFile
          )

          savedProduct = {
            ...savedProduct,
            product_image: imageResult.product_image,
          }

          setEditing(savedProduct)
        } catch (error) {
          setImageError(
            'Product details were saved, but the image ' +
              'upload failed. Click Save Product to retry. ' +
              error.message
          )

          message.warning(
            'Product saved, but image upload failed.'
          )

          refresh()
          return
        }
      }

      message.success(
        isEditing
          ? 'Product updated successfully'
          : 'Product created successfully'
      )

      setModalOpen(false)
      setEditing(null)
      setImageFile(null)
      setImageError(null)

      form.resetFields()

      if (!isEditing) {
        resetPage()
      }

      refresh()
    } catch (error) {
      const fields = Object.entries(
        error.errors || {}
      ).map(([name, errors]) => ({
        name,
        errors,
      }))

      if (fields.length) {
        form.setFields(fields)
      }

      message.error(
        error.message || 'Unable to save product'
      )
    } finally {
      setSubmitting(false)
    }
  }

  async function changeAvailability(product) {
    try {
      if (product.is_active) {
        await productApi.archive(product.id)
        message.success('Product archived')
      } else {
        await productApi.restore(product.id)
        message.success('Product restored')
      }

      refresh()
    } catch (error) {
      message.error(error.message)
    }
  }

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 65,
      sorter: true,
    },
    {
      title: 'Product',
      dataIndex: 'name',
      key: 'name',
      sorter: true,
      render: (name, product) => (
        <Space size={12}>
          <ProductThumbnail
            image={product.product_image}
            name={name}
          />

          <span style={{ fontWeight: 500 }}>
            {name}
          </span>
        </Space>
      ),
    },
    {
      title: 'Brand',
      key: 'brand',
      render: (_, product) =>
        product.brand?.name || 'N/A',
    },
    {
      title: 'Category',
      key: 'category',
      render: (_, product) =>
        product.category?.name || 'N/A',
    },
    {
      title: 'Stock',
      dataIndex: 'stock',
      key: 'stock',
      sorter: true,
      render: (stock) => (
        <Tag color={stock > 0 ? 'green' : 'red'}>
          {stock}
        </Tag>
      ),
    },
    {
      title: 'Price',
      dataIndex: 'price',
      key: 'price',
      sorter: true,
      render: (price) =>
        `$${Number(price).toFixed(2)}`,
    },
    {
      title: 'Status',
      dataIndex: 'is_active',
      key: 'is_active',
      render: (value) => (
        <Tag color={value ? 'green' : 'default'}>
          {value ? 'Active' : 'Archived'}
        </Tag>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, product) => (
        <Space wrap>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => setSelected(product)}
          >
            View
          </Button>

          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => openEdit(product)}
          >
            Edit
          </Button>

          <Popconfirm
            title={
              product.is_active
                ? 'Archive this product?'
                : 'Restore this product?'
            }
            onConfirm={() =>
              changeAvailability(product)
            }
          >
            <Button
              type="link"
              danger={product.is_active}
              icon={
                product.is_active
                  ? <InboxOutlined />
                  : <ReloadOutlined />
              }
            >
              {product.is_active
                ? 'Archive'
                : 'Restore'}
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div style={{ padding: 24 }}>
      <Title level={2}>Products</Title>

      <Space wrap style={{ marginBottom: 20 }}>
        <Input.Search
          allowClear
          placeholder="Search products"
          style={{ width: 260 }}
          onSearch={(value) => {
            setSearch(value)
            resetPage()
          }}
        />

        <Select
          allowClear
          placeholder="Category"
          options={options.categories}
          value={category}
          style={{ width: 170 }}
          onChange={(value) => {
            setCategory(value)
            resetPage()
          }}
        />

        <Select
          allowClear
          placeholder="Status"
          style={{ width: 130 }}
          value={active}
          options={[
            { value: '1', label: 'Active' },
            { value: '0', label: 'Archived' },
          ]}
          onChange={(value) => {
            setActive(value)
            resetPage()
          }}
        />

        <Button
          icon={<ReloadOutlined />}
          onClick={refresh}
        >
          Refresh
        </Button>

        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={openCreate}
        >
          Add Product
        </Button>
      </Space>

      <Table
        rowKey="id"
        columns={columns}
        dataSource={products}
        loading={loading}
        scroll={{ x: 1100 }}
        pagination={{
          ...pagination,
          showSizeChanger: true,
          pageSizeOptions: [5, 10, 20, 50, 100],
        }}
        onChange={(page, _, sort) => {
          setPagination({
            current: page.current,
            pageSize: page.pageSize,
            total: page.total,
          })

          setSorter({
            field: sort.field || 'id',
            order: sort.order || 'descend',
          })
        }}
      />

      {/* Add / Edit Product Modal */}
      <Modal
        title={
          editing ? 'Edit Product' : 'Add Product'
        }
        open={modalOpen}
        onCancel={closeModal}
        onOk={() => form.submit()}
        confirmLoading={submitting}
        closable={!submitting}
        maskClosable={!submitting}
        cancelButtonProps={{
          disabled: submitting,
        }}
        okText="Save Product"
        width={680}
        forceRender
      >
        {imageError && (
          <Alert
            type="warning"
            showIcon
            message="Image upload incomplete"
            description={imageError}
            style={{ marginBottom: 16 }}
          />
        )}

        <Form
          form={form}
          layout="vertical"
          onFinish={saveProduct}
          disabled={submitting}
        >
          <Form.Item label="Product Image">
            <ProductImageUpload
              currentImage={editing?.product_image}
              file={imageFile}
              onChange={handleImageChange}
              disabled={submitting}
            />
          </Form.Item>

          <Form.Item
            name="name"
            label="Product Name"
            rules={[
              {
                required: true,
                whitespace: true,
              },
              { max: 255 },
            ]}
          >
            <Input />
          </Form.Item>

          <Form.Item
            name="category_id"
            label="Category"
            rules={[{ required: true }]}
          >
            <Select options={options.categories} />
          </Form.Item>

          <Form.Item
            name="brand_id"
            label="Brand"
            rules={[{ required: true }]}
          >
            <Select options={options.brands} />
          </Form.Item>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 16,
            }}
          >
            <Form.Item
              name="price"
              label="Price ($)"
              rules={[{ required: true }]}
            >
              <InputNumber
                stringMode
                min={0}
                max={99999999.99}
                precision={2}
                style={{ width: '100%' }}
              />
            </Form.Item>

            <Form.Item
              name="stock"
              label="Stock"
              rules={[{ required: true }]}
            >
              <InputNumber
                min={0}
                max={2147483647}
                precision={0}
                style={{ width: '100%' }}
              />
            </Form.Item>

            <Form.Item
              name="size_value"
              label="Size"
              dependencies={['size_unit']}
              rules={[
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    const unit =
                      getFieldValue('size_unit')

                    const hasValue =
                      value !== undefined &&
                      value !== null &&
                      value !== ''

                    if (Boolean(unit) !== hasValue) {
                      return Promise.reject(
                        new Error(
                          'Size and unit must be provided together.'
                        )
                      )
                    }

                    if (
                      unit === 'pcs' &&
                      hasValue &&
                      !Number.isInteger(Number(value))
                    ) {
                      return Promise.reject(
                        new Error(
                          'Pieces must be a whole number.'
                        )
                      )
                    }

                    return Promise.resolve()
                  },
                }),
              ]}
            >
              <InputNumber
                stringMode
                min={0.01}
                max={999999.99}
                precision={2}
                style={{ width: '100%' }}
              />
            </Form.Item>

            <Form.Item
              name="size_unit"
              label="Size Unit"
            >
              <Select
                allowClear
                options={[
                  { value: 'ml', label: 'ml' },
                  { value: 'g', label: 'g' },
                  { value: 'pcs', label: 'pcs' },
                ]}
              />
            </Form.Item>
          </div>

          <Form.Item
            name="skin_type_ids"
            label="Suitable Skin Types"
            rules={[{ type: 'array', max: 5 }]}
          >
            <Select
              mode="multiple"
              options={options.skinTypes}
            />
          </Form.Item>

          <Form.Item
            name="skin_concern_ids"
            label="Skin Concerns"
            rules={[{ type: 'array', max: 9 }]}
          >
            <Select
              mode="multiple"
              options={options.skinConcerns}
            />
          </Form.Item>

          <Form.Item
            name="description"
            label="Description"
            rules={[{ max: 5000 }]}
          >
            <Input.TextArea rows={3} />
          </Form.Item>

          <Form.Item
            name="ingredients"
            label="Ingredients"
            rules={[{ max: 10000 }]}
          >
            <Input.TextArea rows={3} />
          </Form.Item>

          <Form.Item
            name="how_to_use"
            label="How to Use"
            rules={[{ max: 5000 }]}
          >
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Product Details Modal */}
      <Modal
        title="Product Details"
        open={Boolean(selected)}
        onCancel={() => setSelected(null)}
        footer={null}
        width={640}
      >
        {selected && (
          <>
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                marginBottom: 24,
              }}
            >
              <ProductThumbnail
                image={selected.product_image}
                name={selected.name}
                size={200}
              />
            </div>

            <Descriptions bordered column={1}>
              <Descriptions.Item label="ID">
                {selected.id}
              </Descriptions.Item>

              <Descriptions.Item label="Name">
                {selected.name}
              </Descriptions.Item>

              <Descriptions.Item label="Brand">
                {selected.brand?.name || 'N/A'}
              </Descriptions.Item>

              <Descriptions.Item label="Category">
                {selected.category?.name || 'N/A'}
              </Descriptions.Item>

              <Descriptions.Item label="Price">
                ${Number(selected.price).toFixed(2)}
              </Descriptions.Item>

              <Descriptions.Item label="Stock">
                {selected.stock}
              </Descriptions.Item>

              <Descriptions.Item label="Size">
                {selected.size_value
                  ? `${selected.size_value} ${selected.size_unit}`
                  : 'N/A'}
              </Descriptions.Item>

              <Descriptions.Item label="Skin Types">
                {(selected.skin_types || []).map(
                  (item) => (
                    <Tag key={item.id}>
                      {item.name}
                    </Tag>
                  )
                )}

                {!selected.skin_types?.length && 'N/A'}
              </Descriptions.Item>

              <Descriptions.Item label="Skin Concerns">
                {(selected.skin_concerns || []).map(
                  (item) => (
                    <Tag key={item.id}>
                      {item.name}
                    </Tag>
                  )
                )}

                {!selected.skin_concerns?.length &&
                  'N/A'}
              </Descriptions.Item>

              <Descriptions.Item label="Description">
                {selected.description || 'N/A'}
              </Descriptions.Item>

              <Descriptions.Item label="Ingredients">
                {selected.ingredients || 'N/A'}
              </Descriptions.Item>

              <Descriptions.Item label="How to Use">
                {selected.how_to_use || 'N/A'}
              </Descriptions.Item>

              <Descriptions.Item label="Status">
                <Tag
                  color={
                    selected.is_active
                      ? 'green'
                      : 'default'
                  }
                >
                  {selected.is_active
                    ? 'Active'
                    : 'Archived'}
                </Tag>
              </Descriptions.Item>
            </Descriptions>
          </>
        )}
      </Modal>
    </div>
  )
}

export default ProductsPage
