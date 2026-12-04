import React from "react";
import { Layout, Menu, Typography, Button, Badge, Space } from "antd";
import {
  HomeOutlined,
  AppstoreOutlined,
  ShoppingCartOutlined,
  ShoppingOutlined,
  LoginOutlined,
  LogoutOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Link, useLocation, useNavigate } from "react-router";
import { useCart } from "../context/CartContext";

const { Header } = Layout;
const { Title, Text } = Typography;

const PINK = "#ed6a73";

function NavigationBar({ user: propUser, onLogout }) {
  const { totalCount } = useCart();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  let activeUser = propUser;

  if (!activeUser) {
    try {
      const raw = localStorage.getItem("prettier_auth_user_v1");
      activeUser = raw ? JSON.parse(raw) : null;
    } catch {
      activeUser = null;
    }
  }

  const isHome = pathname === "/shop";
  const isProducts = pathname.startsWith("/shop/products");

  const isCart =
    pathname.startsWith("/shop/cart") ||
    pathname.startsWith("/shop/checkout");

  const isOrders = pathname.startsWith("/shop/orders");
  const isCustomer = activeUser?.role === "customer";

  const navStyle = (active) => ({
    color: active ? PINK : "#1f2937",
    fontWeight: active ? 600 : 400,
  });

  const menuItems = [
    {
      key: "/shop",
      icon: (
        <HomeOutlined
          style={{ color: isHome ? PINK : "#1f2937" }}
        />
      ),
      label: (
        <Link to="/shop" style={navStyle(isHome)}>
          Home
        </Link>
      ),
    },
    {
      key: "/shop/products",
      icon: (
        <AppstoreOutlined
          style={{ color: isProducts ? PINK : "#1f2937" }}
        />
      ),
      label: (
        <Link to="/shop/products" style={navStyle(isProducts)}>
          Products
        </Link>
      ),
    },
    {
      key: "/shop/cart",
      icon: (
        <ShoppingCartOutlined
          style={{ color: isCart ? PINK : "#1f2937" }}
        />
      ),
      label: (
        <Link to="/shop/cart" style={navStyle(isCart)}>
          Cart
          <Badge
            count={totalCount}
            size="small"
            style={{ marginLeft: 4 }}
          />
        </Link>
      ),
    },
  ];

  if (isCustomer) {
    menuItems.push({
      key: "/shop/orders",
      icon: (
        <ShoppingOutlined
          style={{ color: isOrders ? PINK : "#1f2937" }}
        />
      ),
      label: (
        <Link to="/shop/orders" style={navStyle(isOrders)}>
          My Orders
        </Link>
      ),
    });
  }

  function handleLogoutClick() {
    if (onLogout) {
      onLogout();
    } else {
      localStorage.removeItem("prettier_auth_user_v1");
      navigate("/shop");
      window.location.reload();
    }
  }

  return (
    <Header
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "76px",
        padding: "0 48px",
        background: "#ffffff",
        borderBottom: "1px solid #eeeeee",
        display: "flex",
        alignItems: "center",
        zIndex: 1000,
      }}
    >
      <Link
        to="/shop"
        style={{
          textDecoration: "none",
          marginRight: "auto",
        }}
      >
        <Title
          level={3}
          style={{
            margin: 0,
            color: PINK,
            fontWeight: 800,
          }}
        >
          Prettier
        </Title>
      </Link>

      <Menu
        mode="horizontal"
        items={menuItems}
        selectable={false}
        style={{
          borderBottom: "none",
          background: "transparent",
          minWidth: 0,
          flex: 1,
          justifyContent: "center",
        }}
      />

      {activeUser ? (
        <Space size={12} style={{ marginLeft: 24 }}>
          <Text strong style={{ color: "#374151" }}>
            <UserOutlined
              style={{ marginRight: 6, color: PINK }}
            />
            {activeUser.name ||
              activeUser.username ||
              "Customer"}
          </Text>

          <Button
            icon={<LogoutOutlined />}
            onClick={handleLogoutClick}
          >
            Logout
          </Button>
        </Space>
      ) : (
        <Link to="/shop/login" style={{ marginLeft: 30 }}>
          <Button type="primary" icon={<LoginOutlined />}>
            Login
          </Button>
        </Link>
      )}
    </Header>
  );
}

export default NavigationBar;