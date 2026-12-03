import { useEffect, useState } from 'react'
import { userApi } from '../services/adminService'

import {
  Table,
  App,
  Space,
  Modal,
  Form,
  Input,
  Select,
  Button,
  Popconfirm,
  Descriptions,
  Tag,
} from 'antd'

import {
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  PlusOutlined,
} from '@ant-design/icons'

function UserTable() {
  const { message } = App.useApp()

  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedUser, setSelectedUser] = useState(null)
  const [editingUser, setEditingUser] = useState(null)
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)

  const [form] = Form.useForm()
  const [addForm] = Form.useForm()

  const [updating, setUpdating] = useState(false)
  const [adding, setAdding] = useState(false)

  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
    showSizeChanger: true,
    pageSizeOptions: [5, 10, 20, 50],
  })

  const [sorting, setSorting] = useState({
    field: 'id',
    order: 'descend',
  })

  const roleOptions = [
    { value: 'customer', label: 'Customer' },
    { value: 'admin', label: 'Admin' },
  ]

  // Load users
  const fetchUsers = async (
    page = 1,
    pageSize = 10,
    sorter = sorting
  ) => {
    setLoading(true)

    try {
      const allowedFields = ['id', 'name', 'email', 'role']

      const sortBy = allowedFields.includes(sorter.field)
        ? sorter.field
        : 'id'

      const result = await userApi.list({
        page,
        perpage: pageSize,
        sortBy,
        sortDir: sorter.order === 'ascend' ? 'asc' : 'desc',
      })

      setData(result.data || [])

      setPagination((previous) => ({
        ...previous,
        current: result.current_page || page,
        pageSize,
        total: result.total ?? 0,
      }))
    } catch (error) {
      console.error('Failed to load users:', error)
      message.error(error.message || 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  // View user
  const handleView = (user) => {
    setSelectedUser(user)
  }

  // Open update modal
  const handleUpdate = (user) => {
    setEditingUser(user)

    form.setFieldsValue({
      name: user.name || '',
      email: user.email || '',
      role: user.role || 'customer',
    })
  }

  // Delete user
  const handleDelete = async (user) => {
    try {
      await userApi.remove(user.id)

      message.success(`${user.name} was deleted`)

      const nextPage =
        data.length === 1 && pagination.current > 1
          ? pagination.current - 1
          : pagination.current

      await fetchUsers(nextPage, pagination.pageSize)
    } catch (error) {
      console.error('Failed to delete user:', error)

      message.error(
        error.message || 'Unable to delete this user'
      )
    }
  }

  // Create user
  const handleCreateSubmit = async (values) => {
    setAdding(true)

    try {
      await userApi.create({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
        role: values.role,
      })

      message.success('User added successfully')

      setIsAddModalOpen(false)
      addForm.resetFields()

      await fetchUsers(1, pagination.pageSize)
    } catch (error) {
      console.error('Failed to add user:', error)

      message.error(
        error.message || 'Failed to add user'
      )
    } finally {
      setAdding(false)
    }
  }

  // Update user
  const handleUpdateSubmit = async (values) => {
    if (!editingUser) return

    setUpdating(true)

    try {
      await userApi.update(editingUser.id, {
        name: values.name.trim(),
        email: values.email.trim(),
        role: values.role,
      })

      message.success('User updated successfully')

      setEditingUser(null)
      form.resetFields()

      await fetchUsers(
        pagination.current,
        pagination.pageSize
      )
    } catch (error) {
      console.error('Failed to update user:', error)

      message.error(
        error.message || 'Failed to update user'
      )
    } finally {
      setUpdating(false)
    }
  }

  // Pagination and sorting
  const handleTableChange = (newPagination, filters, sorter) => {
    const nextSorter = {
      field: sorter.field || 'id',
      order: sorter.order || 'descend',
    }

    setSorting(nextSorter)

    fetchUsers(
      newPagination.current,
      newPagination.pageSize,
      nextSorter
    )
  }

  // Table columns
  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 70,
      sorter: true,
    },
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      sorter: true,
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
      sorter: true,
    },
    {
      title: 'Role',
      dataIndex: 'role',
      key: 'role',
      sorter: true,
      render: (role) => (
        <Tag color={role === 'admin' ? 'red' : 'blue'}>
          {role === 'admin' ? 'Admin' : 'Customer'}
        </Tag>
      ),
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          <Button
            icon={<EyeOutlined />}
            size="small"
            type="link"
            onClick={() => handleView(record)}
          >
            View
          </Button>

          <Button
            icon={<EditOutlined />}
            size="small"
            type="link"
            onClick={() => handleUpdate(record)}
          >
            Update
          </Button>

          <Popconfirm
            title="Delete this user?"
            description={`Are you sure you want to delete ${record.name}?`}
            okText="Delete"
            cancelText="Cancel"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDelete(record)}
          >
            <Button
              icon={<DeleteOutlined />}
              size="small"
              type="link"
              danger
            >
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <>
      {/* Toolbar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          marginBottom: 16,
        }}
      >
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setIsAddModalOpen(true)}
        >
          Add User
        </Button>
      </div>

      {/* User table */}
      <Table
        rowKey="id"
        columns={columns}
        dataSource={data}
        pagination={pagination}
        loading={loading}
        onChange={handleTableChange}
        scroll={{ x: 750 }}
      />

      {/* Add User Modal */}
      <Modal
        title="Add User"
        open={isAddModalOpen}
        onCancel={() => {
          setIsAddModalOpen(false)
          addForm.resetFields()
        }}
        footer={null}
        centered
      >
        <Form
          form={addForm}
          layout="vertical"
          onFinish={handleCreateSubmit}
          initialValues={{ role: 'customer' }}
          style={{ marginTop: 12 }}
        >
          <Form.Item
            label="Name"
            name="name"
            rules={[
              {
                required: true,
                whitespace: true,
                message: 'Please enter the name',
              },
              { max: 255 },
            ]}
          >
            <Input placeholder="Enter full name" />
          </Form.Item>

          <Form.Item
            label="Email"
            name="email"
            rules={[
              {
                required: true,
                message: 'Please enter the email',
              },
              {
                type: 'email',
                message: 'Please enter a valid email',
              },
            ]}
          >
            <Input placeholder="Enter email address" />
          </Form.Item>

          <Form.Item
            label="Password"
            name="password"
            rules={[
              {
                required: true,
                message: 'Please enter a password',
              },
              {
                min: 6,
                message: 'Password must be at least 6 characters',
              },
            ]}
          >
            <Input.Password placeholder="Enter password" />
          </Form.Item>

          <Form.Item
            label="Role"
            name="role"
            rules={[
              {
                required: true,
                message: 'Please select a role',
              },
            ]}
          >
            <Select options={roleOptions} />
          </Form.Item>

          <Form.Item
            style={{
              textAlign: 'right',
              marginBottom: 0,
              marginTop: 16,
            }}
          >
            <Space>
              <Button onClick={() => addForm.resetFields()}>
                Reset
              </Button>

              <Button
                type="primary"
                htmlType="submit"
                loading={adding}
              >
                Save User
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* View User Modal */}
      <Modal
        title="User Details"
        open={selectedUser !== null}
        onCancel={() => setSelectedUser(null)}
        footer={null}
        centered
        width={520}
      >
        {selectedUser && (
          <Descriptions
            bordered
            column={1}
            size="middle"
          >
            <Descriptions.Item label="ID">
              {selectedUser.id}
            </Descriptions.Item>

            <Descriptions.Item label="Name">
              {selectedUser.name || 'N/A'}
            </Descriptions.Item>

            <Descriptions.Item label="Email">
              {selectedUser.email || 'N/A'}
            </Descriptions.Item>

            <Descriptions.Item label="Role">
              <Tag
                color={
                  selectedUser.role === 'admin'
                    ? 'red'
                    : 'blue'
                }
              >
                {selectedUser.role === 'admin'
                  ? 'Admin'
                  : 'Customer'}
              </Tag>
            </Descriptions.Item>

            <Descriptions.Item label="Total Orders">
              {selectedUser.orders?.length ?? 'N/A'}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>

      {/* Update User Modal */}
      <Modal
        title="Update User"
        open={editingUser !== null}
        onCancel={() => {
          setEditingUser(null)
          form.resetFields()
        }}
        footer={null}
        centered
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleUpdateSubmit}
        >
          <Form.Item
            label="Name"
            name="name"
            rules={[
              {
                required: true,
                whitespace: true,
                message: 'Please enter the name',
              },
              { max: 255 },
            ]}
          >
            <Input />
          </Form.Item>

          <Form.Item
            label="Email"
            name="email"
            rules={[
              {
                required: true,
                message: 'Please enter the email',
              },
              {
                type: 'email',
                message: 'Please enter a valid email',
              },
            ]}
          >
            <Input />
          </Form.Item>

          <Form.Item
            label="Role"
            name="role"
            rules={[
              {
                required: true,
                message: 'Please select a role',
              },
            ]}
          >
            <Select options={roleOptions} />
          </Form.Item>

          <Form.Item
            style={{
              textAlign: 'right',
              marginBottom: 0,
            }}
          >
            <Space>
              <Button
                onClick={() => {
                  setEditingUser(null)
                  form.resetFields()
                }}
              >
                Cancel
              </Button>

              <Button
                type="primary"
                htmlType="submit"
                loading={updating}
              >
                Update User
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}

export default UserTable