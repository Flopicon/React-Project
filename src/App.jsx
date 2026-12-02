import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router";
import { starterProducts } from "./data/products.js";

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
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function App() {
  const [products, setProducts] = useState(starterProducts);
  const [user, setUser] = useState(loadSavedUser);

  useEffect(() => {
    document.title = `${products.length} products | Prettier`;
  }, [products.length]);

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(USER_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [user]);

  function addProduct(newProduct) {
    setProducts((prevProducts) => [...prevProducts, newProduct]);
  }

  function handleLogin(userData) {
    setUser(userData);
  }

  function handleLogout() {
    setUser(null);
  }

  return (
    <CartProvider user={user} authToken={user?.token}>
      <Routes>
        <Route path="/login" element={<Navigate to="/shop/login" replace />} />

        {/* ADMIN LAYOUT */}
        <Route element={<MainLayout onLogout={handleLogout} />}>
          <Route path="/" element={<HomePage products={products} />} />
          <Route path="/products" element={<ProductsPage products={products} />} />
          <Route
            path="/add-product"
            element={<AddProductPage onAddProduct={addProduct} />}
          />
          <Route path="/users" element={<UserPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
        </Route>

        {/* SHOP LAYOUT */}
        <Route element={<ShopLayout user={user} onLogout={handleLogout} />}>
          <Route path="/shop" element={<Shop products={products} />} />
          <Route
            path="/shop/products"
            element={<ShopProductsPage products={products} />}
          />
          <Route
            path="/shop/cart"
            element={<CartCheckoutPage user={user} authToken={user?.token} />}
          />
          <Route
            path="/shop/checkout"
            element={<CartCheckoutPage user={user} authToken={user?.token} />}
          />
          <Route
            path="/shop/orders"
            element={<CartCheckoutPage user={user} authToken={user?.token} />}
          />
          <Route
            path="/shop/login"
            element={<LoginPage onLogin={handleLogin} />}
          />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </CartProvider>
  );
}

export default App;