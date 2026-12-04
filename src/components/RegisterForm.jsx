import { useState } from "react";
import {
  UserOutlined,
  MailOutlined,
  LockOutlined,
} from "@ant-design/icons";
import {
  App,
  Button,
  Form,
  Input,
} from "antd";

import { registerApi } from "../services/authService";

function RegisterForm({ onLogin }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  async function onFinish(values) {
    if (loading) return;

    setLoading(true);

    try {
      const user = await registerApi(values);

      message.success("Account created successfully.");
      onLogin(user);
    } catch (error) {
      const fields = Object.entries(
        error.errors || {}
      ).map(([name, errors]) => ({
        name,
        errors,
      }));

      if (fields.length) {
        form.setFields(fields);
      }

      message.error(
        error.message || "Unable to create account."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Form
      form={form}
      name="register"
      layout="vertical"
      onFinish={onFinish}
      disabled={loading}
    >
      <Form.Item
        name="name"
        rules={[
          {
            required: true,
            whitespace: true,
            message: "Please enter your name.",
          },
          { max: 255 },
        ]}
      >
        <Input
          prefix={<UserOutlined />}
          placeholder="Full name"
          autoComplete="name"
        />
      </Form.Item>

      <Form.Item
        name="email"
        rules={[
          {
            required: true,
            message: "Please enter your email.",
          },
          {
            type: "email",
            message: "Please enter a valid email.",
          },
          { max: 255 },
        ]}
      >
        <Input
          prefix={<MailOutlined />}
          placeholder="Email address"
          autoComplete="email"
        />
      </Form.Item>

      <Form.Item
        name="password"
        rules={[
          {
            required: true,
            message: "Please enter a password.",
          },
          {
            min: 8,
            message: "Use at least 8 characters.",
          },
        ]}
      >
        <Input.Password
          prefix={<LockOutlined />}
          placeholder="Password"
          autoComplete="new-password"
        />
      </Form.Item>

      <Form.Item
        name="password_confirmation"
        dependencies={["password"]}
        rules={[
          {
            required: true,
            message: "Please confirm your password.",
          },
          ({ getFieldValue }) => ({
            validator(_, value) {
              if (
                !value ||
                getFieldValue("password") === value
              ) {
                return Promise.resolve();
              }

              return Promise.reject(
                new Error("Passwords do not match.")
              );
            },
          }),
        ]}
      >
        <Input.Password
          prefix={<LockOutlined />}
          placeholder="Confirm password"
          autoComplete="new-password"
        />
      </Form.Item>

      <Form.Item>
        <Button
          block
          type="primary"
          htmlType="submit"
          loading={loading}
        >
          Create Account
        </Button>
      </Form.Item>
    </Form>
  );
}

export default RegisterForm;