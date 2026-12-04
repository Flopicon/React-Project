import { useState } from "react";
import { Layout, ConfigProvider, Breadcrumb, Typography, Button } from "antd";

import { LogoutOutlined } from "@ant-design/icons";
import { Link, Outlet, useLocation } from "react-router";

import Navigation from "../components/Navigation.jsx";

const { Content, Sider, Footer } = Layout;
const { Text } = Typography;

function MainLayout({ onLogout }) {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  const breadcrumbMap = {
    "/admin": ["Overview"],
    "/admin/products": ["Products"],
    "/admin/categories": ["Categories"],
    "/admin/brands": ["Brands"],
    "/admin/orders": ["Orders & Payments"],
    "/admin/users": ["Users"],
    "/admin/add-product": ["Products", "Add Product"],
  };

  const currentBreadcrumbs = breadcrumbMap[location.pathname] || ["Overview"];

  const breadcrumbItems = [
    {
      title: <Link to="/admin">Prettier Admin</Link>,
    },
    ...currentBreadcrumbs.map((crumb, index) => ({
      title:
        index === currentBreadcrumbs.length - 1 ? crumb : <Text>{crumb}</Text>,
    })),
  ];

  return (
    <ConfigProvider
      theme={{
        token: {
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
        },
      }}
    >
      <Layout className="prettier-admin" style={{ minHeight: "100vh" }}>
        <Sider
          collapsible
          collapsed={collapsed}
          onCollapse={setCollapsed}
          width={240}
          collapsedWidth={80}
          style={{
            overflow: "auto",
            height: "100vh",
            position: "sticky",
            top: 0,
            left: 0,
            background: "#090029",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              minHeight: "calc(100vh - 48px)",
            }}
          >
            <Navigation isCollapsed={collapsed} />

            <div
              style={{
                marginTop: "auto",
                padding: 16,
              }}
            >
              <Button
                block
                danger
                ghost
                icon={<LogoutOutlined />}
                onClick={onLogout}
                title="Logout"
              >
                {!collapsed && "Logout"}
              </Button>
            </div>
          </div>
        </Sider>

        <Layout style={{ background: "#f5f7fa" }}>
          <Content
            style={{
              margin: "20px 24px 0",
              minHeight: 280,
            }}
          >
            <Breadcrumb items={breadcrumbItems} style={{ marginBottom: 16 }} />

            <div
              className="content-surface"
              style={{
                padding: 28,
                background: "#ffffff",
                borderRadius: 10,
                minHeight: "calc(100vh - 180px)",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <Outlet />
            </div>
          </Content>

          <Footer
            style={{
              textAlign: "center",
              color: "#8c8c8c",
              padding: "16px 50px",
            }}
          >
            Prettier Cosmetics © {new Date().getFullYear()}
          </Footer>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
}

export default MainLayout;
