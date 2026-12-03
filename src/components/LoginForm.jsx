import { useState } from "react";
import {
  LockOutlined,
  MailOutlined,
} from "@ant-design/icons";
import {
  Button,
  Form,
  Input,
  message,
} from "antd";
import { loginApi } from "../services/authService";

function LoginForm({ onLogin }) {
  const [loading, setLoading] = useState(false);

  async function onFinish(values) {
    setLoading(true);

    try {
      const user = await loginApi(
        values.email.trim(),
        values.password
      );

      onLogin(user);
      message.success("Logged in successfully.");
    } catch (error) {
      message.error(
        error.message || "Unable to log in."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Form
      name="login"
      onFinish={onFinish}
      autoComplete="on"
      layout="vertical"
    >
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
            message: "Please enter your password.",
          },
        ]}
      >
        <Input.Password
          prefix={<LockOutlined />}
          placeholder="Password"
          autoComplete="current-password"
        />
      </Form.Item>

      <Form.Item>
        <Button
          block
          type="primary"
          htmlType="submit"
          loading={loading}
        >
          Log in
        </Button>
      </Form.Item>
    </Form>
  );
}

export default LoginForm;