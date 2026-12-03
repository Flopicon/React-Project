import { useEffect, useState } from "react";
import { Navigate, Route, Routes, Outlet, useLocation } from "react-router";
import { Spin, Result, Button } from "antd";

import { starterProducts } from "./data/products.js";
import { fetchCurrentUser, logoutApi } from "./services/authService";

import HomePage from "./pages/HomePage.jsx";
import ProductsPage from "./pages/ProductsPage.jsx";
import AddProductPage from "./pages/AddProductPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import UserPage from "./pages/UserPage.jsx";
import CategoriesPage from "./pages/CategoriesPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";

import Shop from "./pages/User/Shop.jsx";
import ShopProductsPage from "./pages/Shop/ShopProductsPage.jsx";
import CartCheckoutPage from "./pages/Shop/CartCheckoutPage.jsx";

import MainLayout from "./layouts/MainLayout.jsx";
import ShopLayout from "./layouts/ShopLayout.jsx";
import { CartProvider } from "./context/CartContext.jsx";

const USER_STORAGE_KEY = "prettier_auth_user_v1";

function loadSavedUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    const user = raw ? JSON.parse(raw) : null;

    return user?.token && !user.isMock ? user : null;
  } catch {
    return null;
  }
}

function RequireAuth({ user, role }) {
  const location = useLocation();

  if (!user) {
    return (
      <Navigate
        to="/shop/login"
        state={{ redirectTo: location.pathname }}
        replace
      />
    );
  }

  if (role && user.role !== role) {
    return <Navigate to="/shop" replace />;
  }

  return <Outlet />;
}

function App() {
  const [products, setProducts] = useState(starterProducts);
  const [user, setUser] = useState(loadSavedUser);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    document.title = "Prettier";
  }, []);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      const saved = loadSavedUser();

      try {
        if (saved?.token) {
          const currentUser = await fetchCurrentUser(saved.token);

          if (active) setUser(currentUser);
        }
      } catch (error) {
        if (!active) return;

        if (error.status === 401 || error.status === 403) {
          localStorage.removeItem(USER_STORAGE_KEY);
          setUser(null);
        } else {
          setAuthError(error.message);
        }
      } finally {
        if (active) setCheckingAuth(false);
      }
    }

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (checkingAuth || authError) return;

    if (user) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  }, [user, checkingAuth, authError]);

  function addProduct(newProduct) {
    setProducts((previous) => [...previous, newProduct]);
  }

  function handleLogin(userData) {
    setUser(userData);
  }

  async function handleLogout() {
    try {
      if (user?.token) {
        await logoutApi(user.token);
      }
    } catch (error) {
      console.error("Token revocation failed:", error.message);
    } finally {
      localStorage.removeItem(USER_STORAGE_KEY);
      setUser(null);
    }
  }

  if (checkingAuth) {
    return (
      <div style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
      }}>
        <Spin size="large" />
      </div>
    );
  }

  if (authError) {
    return (
      <Result
        status="error"
        title="Unable to verify your session"
        subTitle={authError}
        extra={
          <Button onClick={() => window.location.reload()}>
            Retry
          </Button>
        }
      />
    );
  }

  const customer = user?.role === "customer" ? user : null;

  return (
    <CartProvider user={customer} authToken={customer?.token}>
      <Routes>
        <Route path="/" element={<Navigate to="/shop" replace />} />

        <Route
          path="/login"
          element={<Navigate to="/shop/login" replace />}
        />

        {/* ADMIN — PROTECTED */}
        <Route element={<RequireAuth user={user} role="admin" />}>
          <Route
            path="/admin"
            element={<MainLayout onLogout={handleLogout} />}
          >
            <Route index element={<HomePage products={products} />} />

            <Route
              path="products"
              element={<ProductsPage products={products} />}
            />

            <Route
              path="add-product"
              element={<AddProductPage onAddProduct={addProduct} />}
            />

            <Route path="users" element={<UserPage />} />
            <Route path="categories" element={<CategoriesPage />} />
          </Route>
        </Route>

        {/* SHOP — PUBLIC */}
        <Route element={
          <ShopLayout user={user} onLogout={handleLogout} />
        }>
          <Route
            path="/shop"
            element={<Shop products={products} />}
          />

          <Route
            path="/shop/products"
            element={<ShopProductsPage products={products} />}
          />

          <Route
            path="/shop/cart"
            element={
              <CartCheckoutPage
                user={customer}
                authToken={customer?.token}
              />
            }
          />

          <Route
            path="/shop/login"
            element={<LoginPage onLogin={handleLogin} />}
          />

          {/* CUSTOMER — PROTECTED */}
          <Route
            element={<RequireAuth user={user} role="customer" />}
          >
            <Route
              path="/shop/checkout"
              element={
                <CartCheckoutPage
                  user={customer}
                  authToken={customer?.token}
                />
              }
            />

            <Route
              path="/shop/orders"
              element={
                <CartCheckoutPage
                  user={customer}
                  authToken={customer?.token}
                />
              }
            />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </CartProvider>
  );
}

export default App;