import { useEffect, useState } from 'react'
import {
  App,
  Button,
  Form,
  Input,
  Modal,
  Space,
  Table,
  Popconfirm,
} from 'antd'

import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
} from '@ant-design/icons'

import { categoryApi } from '../services/adminService'

function CategoriesPage() {
  const { message } = App.useApp()
  const [form] = Form.useForm()

  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)

  async function loadCategories() {
    setLoading(true)

    try {
      setCategories(await categoryApi.list())
    } catch (error) {
      message.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCategories()
  }, [])

  function openModal(category = null) {
    setEditing(category)
    form.resetFields()

    if (category) {
      form.setFieldsValue({
        name: category.name,
        description: category.description,
      })
    }

    setModalOpen(true)
  }

  async function saveCategory(values) {
    setSubmitting(true)

    try {
      const payload = {
        name: values.name.trim(),
        description: values.description || null,
      }

      if (editing) {
        await categoryApi.update(editing.id, payload)
      } else {
        await categoryApi.create(payload)
      }

      message.success('Category saved successfully')
      setModalOpen(false)
      form.resetFields()
      loadCategories()
    } catch (error) {
      message.error(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function removeCategory(category) {
    try {
      await categoryApi.remove(category.id)
      message.success('Category deleted')
      loadCategories()
    } catch (error) {
      message.error(
        'Could not delete category. It may contain existing products.'
      )
    }
  }

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      width: 80,
    },
    {
      title: 'Category',
      dataIndex: 'name',
    },
    {
      title: 'Description',
      dataIndex: 'description',
      render: (value) => value || '—',
    },
    {
      title: 'Actions',
      render: (_, category) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => openModal(category)}
          >
            Edit
          </Button>

          <Popconfirm
            title="Delete this category?"
            onConfirm={() => removeCategory(category)}
          >
            <Button
              type="link"
              danger
              icon={<DeleteOutlined />}
            >
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div style={{ padding: 24 }}>
      <div className="page-heading-row">
        <h2 style={{ margin: 0 }}>Categories</h2>

        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => openModal()}
        >
          Add Category
        </Button>
      </div>

      <Table
        rowKey="id"
        columns={columns}
        dataSource={categories}
        loading={loading}
        pagination={{
          pageSize: 10,
          showSizeChanger: true,
        }}
      />

      <Modal
        title={editing ? 'Edit Category' : 'Add Category'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={submitting}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={saveCategory}
        >
          <Form.Item
            label="Category Name"
            name="name"
            rules={[
              { required: true },
              { min: 2, max: 255 },
            ]}
          >
            <Input placeholder="e.g. Toner" />
          </Form.Item>

          <Form.Item
            label="Description"
            name="description"
          >
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default CategoriesPage