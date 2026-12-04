import { useLocation, useNavigate } from "react-router";
import { Menu } from "antd";

import {
  AppstoreOutlined,
  TagsOutlined,
  TagOutlined,
  HomeOutlined,
  ShopOutlined,
  UserOutlined,
  ShoppingCartOutlined,
} from "@ant-design/icons";

import Logomakeup from "../assets/makeup.png";

function Navigation({ isCollapsed }) {
  const location = useLocation();
  const navigate = useNavigate();

  const menuItems = [
    {
      key: "/admin",
      icon: <HomeOutlined />,
      label: "Overview",
    },
    {
      key: "/admin/products",
      icon: <AppstoreOutlined />,
      label: "Products",
    },
    {
      key: "/admin/categories",
      icon: <TagsOutlined />,
      label: "Categories",
    },
    {
      key: "/admin/brands",
      icon: <TagOutlined />,
      label: "Brands",
    },
    {
      key: "/admin/orders",
      icon: <ShoppingCartOutlined />,
      label: "Orders & Payments",
    },
    {
      key: "/admin/users",
      icon: <UserOutlined />,
      label: "Users",
    },
    {
      key: "/shop",
      icon: <ShopOutlined />,
      label: "Shop",
    },
  ];

  const activeKey =
    location.pathname === "/admin/add-product"
      ? "/admin/products"
      : location.pathname;

  function handleMenuClick({ key }) {
    if (key.startsWith("/")) {
      navigate(key);
    }
  }

  return (
    <div className="nav-container">
      <div
        className="brand"
        onClick={() => navigate("/admin")}
        style={{ cursor: "pointer" }}
      >
        <span className="brand-mark">
          <img src={Logomakeup} width={30} alt="Prettier logo" />
        </span>

        {!isCollapsed && <span className="nav-label">Prettier Cosmetics</span>}
      </div>

      <Menu
        theme="dark"
        mode="inline"
        selectedKeys={[activeKey]}
        items={menuItems}
        onClick={handleMenuClick}
        style={{
          borderRight: 0,
          background: "transparent",
        }}
      />
    </div>
  );
}

export default Navigation;
