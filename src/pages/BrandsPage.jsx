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

import { brandApi } from '../services/adminService'

function BrandsPage() {
  const { message } = App.useApp()
  const [form] = Form.useForm()

  const [brands, setBrands] = useState([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  async function loadBrands() {
    setLoading(true)

    try {
      setBrands(await brandApi.list())
    } catch (error) {
      message.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBrands()
  }, [])

  function openModal(brand = null) {
    setEditing(brand)
    form.resetFields()

    if (brand) {
      form.setFieldsValue({
        name: brand.name,
      })
    }

    setModalOpen(true)
  }

  async function saveBrand(values) {
    if (submitting) return

    setSubmitting(true)

    try {
      const payload = {
        name: values.name.trim(),
      }

      if (editing) {
        await brandApi.update(editing.id, payload)
      } else {
        await brandApi.create(payload)
      }

      message.success(
        editing
          ? 'Brand updated successfully'
          : 'Brand created successfully'
      )

      setModalOpen(false)
      form.resetFields()

      await loadBrands()
    } catch (error) {
      if (error.errors?.name) {
        form.setFields([
          {
            name: 'name',
            errors: error.errors.name,
          },
        ])
      } else {
        message.error(error.message)
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function removeBrand(brand) {
    setDeletingId(brand.id)

    try {
      await brandApi.remove(brand.id)

      message.success('Brand deleted')

      await loadBrands()
    } catch (error) {
      message.error(error.message)
    } finally {
      setDeletingId(null)
    }
  }

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      width: 80,
    },
    {
      title: 'Brand',
      dataIndex: 'name',
    },
    {
      title: 'Slug',
      dataIndex: 'slug',
    },
    {
      title: 'Actions',
      render: (_, brand) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            disabled={deletingId !== null}
            onClick={() => openModal(brand)}
          >
            Edit
          </Button>

          <Popconfirm
            title="Delete this brand?"
            description="Brands assigned to products cannot be deleted."
            onConfirm={() => removeBrand(brand)}
            okText="Delete"
            cancelText="Cancel"
            okButtonProps={{ danger: true }}
          >
            <Button
              type="link"
              danger
              icon={<DeleteOutlined />}
              loading={deletingId === brand.id}
              disabled={
                deletingId !== null &&
                deletingId !== brand.id
              }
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
        <h2 style={{ margin: 0 }}>Brands</h2>

        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => openModal()}
        >
          Add Brand
        </Button>
      </div>

      <Table
        rowKey="id"
        columns={columns}
        dataSource={brands}
        loading={loading}
        pagination={{
          pageSize: 10,
          showSizeChanger: true,
        }}
      />

      <Modal
        title={editing ? 'Edit Brand' : 'Add Brand'}
        open={modalOpen}
        onCancel={() => {
          if (!submitting) {
            setModalOpen(false)
          }
        }}
        onOk={() => form.submit()}
        confirmLoading={submitting}
        maskClosable={!submitting}
        closable={!submitting}
        keyboard={!submitting}
        cancelButtonProps={{
          disabled: submitting,
        }}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={saveBrand}
          disabled={submitting}
        >
          <Form.Item
            label="Brand Name"
            name="name"
            rules={[
              {
                required: true,
                whitespace: true,
                message: 'Please enter a brand name.',
              },
              {
                max: 100,
                message: 'Maximum 100 characters.',
              },
            ]}
          >
            <Input
              placeholder="e.g. CeraVe"
              maxLength={100}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default BrandsPage