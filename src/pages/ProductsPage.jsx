import { useEffect, useState } from 'react'
import {
  App,
  Button,
  Descriptions,
  Form,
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
} from '@ant-design/icons'

import {
  productApi,
  fetchProductOptions,
} from '../services/adminService'

const { Title } = Typography

function ProductsPage() {
  const { message } = App.useApp()
  const [form] = Form.useForm()

  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [editing, setEditing] = useState(null)
  const [selected, setSelected] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)

  const [options, setOptions] = useState({
    categories: [],
    brands: [],
    skinTypes: [],
    skinConcerns: [],
  })

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState()
  const [brand, setBrand] = useState()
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
          brand,
          is_active: active,
          sortBy: sorter.field || 'id',
          sortDir: sorter.order === 'ascend' ? 'asc' : 'desc',
        })

        if (!current) return

        setProducts(response.data)

        setPagination((previous) => ({
          ...previous,
          total: response.total,
        }))
      } catch (error) {
        if (current) message.error(error.message)
      } finally {
        if (current) setLoading(false)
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
    brand,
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
    form.resetFields()

    form.setFieldsValue({
      name: product.name,
      price: product.price,
      stock: product.stock,
      category_id: product.category_id,
      brand_id: product.brand_id,
      description: product.description,
      product_image: product.product_image,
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

  async function saveProduct(values) {
    setSubmitting(true)

    try {
      const payload = {
        name: values.name.trim(),
        category_id: values.category_id,
        brand_id: values.brand_id,
        price: values.price,
        stock: values.stock,
        description: values.description || null,
        product_image: values.product_image || null,
        ingredients: values.ingredients || null,
        how_to_use: values.how_to_use || null,
        size_value: values.size_value ?? null,
        size_unit: values.size_unit || null,
        skin_type_ids: values.skin_type_ids || [],
        skin_concern_ids: values.skin_concern_ids || [],
      }

      if (editing) {
        await productApi.update(editing.id, payload)
      } else {
        await productApi.create(payload)
      }

      message.success(
        editing ? 'Product updated' : 'Product created'
      )

      setModalOpen(false)
      form.resetFields()
      refresh()
    } catch (error) {
      const fields = Object.entries(
        error.errors || {}
      ).map(([name, errors]) => ({
        name,
        errors,
      }))

      if (fields.length) form.setFields(fields)

      message.error(error.message)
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
      width: 65,
      sorter: true,
    },
    {
      title: 'Product',
      dataIndex: 'name',
      sorter: true,
    },
    {
      title: 'Brand',
      render: (_, product) =>
        product.brand?.name || '—',
    },
    {
      title: 'Category',
      render: (_, product) =>
        product.category?.name || '—',
    },
    {
      title: 'Stock',
      dataIndex: 'stock',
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
      sorter: true,
      render: (price) =>
        `$${Number(price).toFixed(2)}`,
    },
    {
      title: 'Status',
      dataIndex: 'is_active',
      render: (value) => (
        <Tag color={value ? 'green' : 'default'}>
          {value ? 'Active' : 'Archived'}
        </Tag>
      ),
    },
    {
      title: 'Actions',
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
            onConfirm={() => changeAvailability(product)}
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
              {product.is_active ? 'Archive' : 'Restore'}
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
        scroll={{ x: 1000 }}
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

      <Modal
        title={editing ? 'Edit Product' : 'Add Product'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={submitting}
        okText="Save Product"
        width={680}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={saveProduct}
        >
          <Form.Item
            name="name"
            label="Product Name"
            rules={[{ required: true, max: 255 }]}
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

          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 16,
          }}>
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
          >
            <Select
              mode="multiple"
              options={options.skinTypes}
            />
          </Form.Item>

          <Form.Item
            name="skin_concern_ids"
            label="Skin Concerns"
          >
            <Select
              mode="multiple"
              options={options.skinConcerns}
            />
          </Form.Item>

          <Form.Item
            name="product_image"
            label="Image Path / URL"
            rules={[{ max: 255 }]}
          >
            <Input />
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

      <Modal
        title="Product Details"
        open={Boolean(selected)}
        onCancel={() => setSelected(null)}
        footer={null}
        width={640}
      >
        {selected && (
          <Descriptions bordered column={1}>
            <Descriptions.Item label="ID">
              {selected.id}
            </Descriptions.Item>

            <Descriptions.Item label="Name">
              {selected.name}
            </Descriptions.Item>

            <Descriptions.Item label="Brand">
              {selected.brand?.name || '—'}
            </Descriptions.Item>

            <Descriptions.Item label="Category">
              {selected.category?.name || '—'}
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
                : '—'}
            </Descriptions.Item>

            <Descriptions.Item label="Skin Types">
              {(selected.skin_types || []).map((item) => (
                <Tag key={item.id}>{item.name}</Tag>
              ))}
            </Descriptions.Item>

            <Descriptions.Item label="Skin Concerns">
              {(selected.skin_concerns || []).map((item) => (
                <Tag key={item.id}>{item.name}</Tag>
              ))}
            </Descriptions.Item>

            <Descriptions.Item label="Description">
              {selected.description || '—'}
            </Descriptions.Item>

            <Descriptions.Item label="Ingredients">
              {selected.ingredients || '—'}
            </Descriptions.Item>

            <Descriptions.Item label="How to Use">
              {selected.how_to_use || '—'}
            </Descriptions.Item>

            <Descriptions.Item label="Status">
              {selected.is_active ? 'Active' : 'Archived'}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  )
}

export default ProductsPage