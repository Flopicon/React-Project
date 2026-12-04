import { useEffect, useState } from "react";
import { Navigate, Route, Routes, Outlet, useLocation } from "react-router";
import { Spin, Result, Button } from "antd";

import { fetchShopProducts } from "./services/shopProductService";
import { fetchCurrentUser, logoutApi } from "./services/authService";

import HomePage from "./pages/HomePage.jsx";
import ProductsPage from "./pages/ProductsPage.jsx";
import CategoriesPage from "./pages/CategoriesPage.jsx";
import UserPage from "./pages/UserPage.jsx";
import OrdersPage from "./pages/OrdersPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";

import Shop from "./pages/User/Shop.jsx";
import ShopProductsPage from "./pages/Shop/ShopProductsPage.jsx";
import CartCheckoutPage from "./pages/Shop/CartCheckoutPage.jsx";
import CustomerOrdersPage from "./pages/Shop/CustomerOrdersPage.jsx";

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
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState(null);
  const [productsRevision, setProductsRevision] = useState(0);

  const [user, setUser] = useState(loadSavedUser);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authError, setAuthError] = useState(null);

  // Application title
  useEffect(() => {
    document.title = "Prettier";
  }, []);

  // Restore authentication session
  useEffect(() => {
    let active = true;

    async function restoreSession() {
      const saved = loadSavedUser();

      try {
        if (saved?.token) {
          const currentUser = await fetchCurrentUser(saved.token);

          if (active) {
            localStorage.setItem(
              USER_STORAGE_KEY,
              JSON.stringify(currentUser)
            );

            setUser(currentUser);
          }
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

  // Load real storefront products
  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts() {
      setProductsLoading(true);
      setProductsError(null);

      try {
        const data = await fetchShopProducts(controller.signal);

        if (!controller.signal.aborted) {
          setProducts(data);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setProductsError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setProductsLoading(false);
        }
      }
    }

    loadProducts();

    return () => controller.abort();
  }, [productsRevision]);

  function handleLogin(userData) {
    localStorage.setItem(
      USER_STORAGE_KEY,
      JSON.stringify(userData)
    );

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
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
        }}
      >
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

  // Shared product loading and error handling
  function renderProductPage(Page) {
    if (productsLoading) {
      return (
        <div
          style={{
            minHeight: "50vh",
            display: "grid",
            placeItems: "center",
          }}
        >
          <Spin size="large" />
        </div>
      );
    }

    if (productsError) {
      return (
        <Result
          status="error"
          title="Unable to load products"
          subTitle={productsError}
          extra={
            <Button
              onClick={() => setProductsRevision((v) => v + 1)}
            >
              Retry
            </Button>
          }
        />
      );
    }

    return <Page products={products} />;
  }

  return (
    <CartProvider user={customer} authToken={customer?.token}>
      <Routes>
        <Route path="/" element={<Navigate to="/shop" replace />} />

        <Route
          path="/login"
          element={<Navigate to="/shop/login" replace />}
        />

        {/* Protected Admin Routes */}
        <Route element={<RequireAuth user={user} role="admin" />}>
          <Route
            path="/admin"
            element={<MainLayout onLogout={handleLogout} />}
          >
            <Route index element={<HomePage />} />

            <Route path="products" element={<ProductsPage />} />

            <Route
              path="add-product"
              element={<Navigate to="/admin/products" replace />}
            />

            <Route path="categories" element={<CategoriesPage />} />

            <Route path="users" element={<UserPage />} />

            <Route path="orders" element={<OrdersPage />} />
          </Route>
        </Route>

        {/* Public Storefront */}
        <Route
          element={
            <ShopLayout user={user} onLogout={handleLogout} />
          }
        >
          <Route
            path="/shop"
            element={renderProductPage(Shop)}
          />

          <Route
            path="/shop/products"
            element={renderProductPage(ShopProductsPage)}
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

          {/* Protected Customer Routes */}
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
                <CustomerOrdersPage authToken={customer?.token} />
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