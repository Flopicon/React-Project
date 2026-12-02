// src/context/CartContext.jsx
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { message } from "antd";
import {
  fetchAccountCart,
  syncAccountCartItem,
  removeAccountCartItem,
  mergeGuestCartApi,
} from "../services/cartCheckoutService";

const GUEST_CART_KEY = "prettier_guest_cart_v1";
const DELIVERY_FEE = 1.0;

const CartContext = createContext(null);

function normalizeItem(raw) {
  const price = Number(raw.price ?? 0);
  const quantity = Math.max(1, Number(raw.quantity ?? 1));
  const maxStock =
    raw.stock !== undefined && raw.stock !== null ? Number(raw.stock) : Infinity;

  return {
    productId: raw.productId ?? raw.id ?? raw.product_id,
    name: raw.name ?? "Untitled Product",
    price,
    quantity: Math.min(quantity, maxStock > 0 ? maxStock : quantity),
    stock: maxStock,
    image: raw.image ?? raw.product_image ?? "",
    isMock: Boolean(raw.isMock),
  };
}

function readGuestCart() {
  try {
    const saved = localStorage.getItem(GUEST_CART_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed.map(normalizeItem) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ user, authToken, onMergeComplete, children }) {
  const [items, setItems] = useState(() => readGuestCart());
  const [loading, setLoading] = useState(false);
  const [merging, setMerging] = useState(false);
  const [mergeError, setMergeError] = useState(null);
  const [serverTotals, setServerTotals] = useState(null);

  const isAuthenticated = Boolean(user);

  // Persist guest cart locally when unauthenticated
  useEffect(() => {
    if (!isAuthenticated) {
      try {
        localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
      } catch {
        // Ignore storage quota errors
      }
    }
  }, [items, isAuthenticated]);

  // Load account cart on login and merge any existing guest cart items
  useEffect(() => {
    let active = true;

    async function initAuthenticatedCart() {
      if (!isAuthenticated) {
        setServerTotals(null);
        setMergeError(null);
        setItems(readGuestCart());
        return;
      }

      setLoading(true);
      setMergeError(null);
      const guestItems = readGuestCart();

      try {
        let nextCart = await fetchAccountCart(authToken);

        if (guestItems.length > 0) {
          setMerging(true);
          const merged = await mergeGuestCartApi(guestItems, nextCart.items, authToken);
          nextCart = merged;
          localStorage.removeItem(GUEST_CART_KEY);
          onMergeComplete?.(merged);
        }

        if (!active) return;
        setItems((nextCart.items || []).map(normalizeItem));
        setServerTotals(nextCart.totals || null);
      } catch (err) {
        if (!active) return;
        setMergeError(err?.message || "Failed to sync or merge cart.");
        // Keep guest items intact if merge fails so nothing is silently lost
        if (guestItems.length > 0) {
          setItems(guestItems);
        }
      } finally {
        if (active) {
          setLoading(false);
          setMerging(false);
        }
      }
    }

    initAuthenticatedCart();
    return () => {
      active = false;
    };
  }, [isAuthenticated, authToken]);

  async function retryMerge() {
    if (!isAuthenticated) return;
    const guestItems = readGuestCart();
    if (guestItems.length === 0) return;

    setMerging(true);
    setMergeError(null);
    try {
      const merged = await mergeGuestCartApi(guestItems, items, authToken);
      localStorage.removeItem(GUEST_CART_KEY);
      setItems((merged.items || []).map(normalizeItem));
      setServerTotals(merged.totals || null);
      message.success("Guest cart merged with your account.");
    } catch (err) {
      setMergeError(err?.message || "Merge retry failed.");
      message.error("Could not merge guest cart. Please try again.");
    } finally {
      setMerging(false);
    }
  }

  async function addItem(product, qtyToAdd = 1) {
    const stock =
      product.stock !== undefined && product.stock !== null
        ? Number(product.stock)
        : Infinity;

    if (stock <= 0) {
      message.warning("This item is currently out of stock.");
      return false;
    }

    const previousItems = [...items];
    const existing = previousItems.find(
      (entry) => String(entry.productId) === String(product.id ?? product.productId)
    );

    const desiredQty = (existing ? existing.quantity : 0) + Number(qtyToAdd || 1);
    if (desiredQty > stock) {
      message.warning(`Only ${stock} available in stock.`);
    }
    const finalQty = Math.min(desiredQty, stock);

    const updatedItem = normalizeItem({
      ...product,
      productId: product.id ?? product.productId,
      quantity: finalQty,
      stock,
    });

    const nextItems = existing
      ? previousItems.map((entry) =>
          String(entry.productId) === String(updatedItem.productId) ? updatedItem : entry
        )
      : [...previousItems, updatedItem];

    setItems(nextItems);
    setServerTotals(null);

    if (isAuthenticated) {
      try {
        const res = await syncAccountCartItem(updatedItem, authToken);
        if (res?.items) {
          setItems(res.items.map(normalizeItem));
        }
        if (res?.totals) {
          setServerTotals(res.totals);
        }
      } catch (err) {
        setItems(previousItems);
        message.error(err?.message || "Failed to update account cart.");
        return false;
      }
    }

    return true;
  }

  async function updateQuantity(productId, nextQty) {
    const qty = Number(nextQty);
    if (qty <= 0) {
      return removeItem(productId);
    }

    const previousItems = [...items];
    const target = previousItems.find(
      (entry) => String(entry.productId) === String(productId)
    );
    if (!target) return false;

    const clampedQty = target.stock > 0 ? Math.min(qty, target.stock) : qty;
    const nextItems = previousItems.map((entry) =>
      String(entry.productId) === String(productId)
        ? { ...entry, quantity: clampedQty }
        : entry
    );

    setItems(nextItems);
    setServerTotals(null);

    if (isAuthenticated) {
      try {
        const res = await syncAccountCartItem(
          { ...target, quantity: clampedQty },
          authToken
        );
        if (res?.items) setItems(res.items.map(normalizeItem));
        if (res?.totals) setServerTotals(res.totals);
      } catch (err) {
        setItems(previousItems);
        message.error(err?.message || "Could not update quantity.");
        return false;
      }
    }

    return true;
  }

  async function removeItem(productId) {
    const previousItems = [...items];
    const nextItems = previousItems.filter(
      (entry) => String(entry.productId) !== String(productId)
    );

    setItems(nextItems);
    setServerTotals(null);

    if (isAuthenticated) {
      try {
        const res = await removeAccountCartItem(productId, authToken);
        if (res?.items) setItems(res.items.map(normalizeItem));
        if (res?.totals) setServerTotals(res.totals);
      } catch (err) {
        setItems(previousItems);
        message.error(err?.message || "Could not remove item from cart.");
        return false;
      }
    }

    return true;
  }

  function clearCartLocal() {
    setItems([]);
    setServerTotals(null);
    if (!isAuthenticated) {
      localStorage.removeItem(GUEST_CART_KEY);
    }
  }

  const computed = useMemo(() => {
    const localSubtotal = items.reduce(
      (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
      0
    );
    const totalCount = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);

    const subtotal =
      serverTotals?.subtotal !== undefined
        ? Number(serverTotals.subtotal)
        : Number(localSubtotal.toFixed(2));
    const deliveryFee =
      serverTotals?.delivery_fee !== undefined
        ? Number(serverTotals.delivery_fee)
        : items.length > 0
        ? DELIVERY_FEE
        : 0;
    const total =
      serverTotals?.total !== undefined
        ? Number(serverTotals.total)
        : Number((subtotal + deliveryFee).toFixed(2));

    return {
      totalCount,
      subtotal,
      deliveryFee,
      total,
    };
  }, [items, serverTotals]);

  const value = {
    items,
    loading,
    merging,
    mergeError,
    isAuthenticated,
    ...computed,
    addItem,
    updateQuantity,
    removeItem,
    retryMerge,
    clearCartLocal,
    setServerTotals,
    setItems: (next) => setItems(next.map(normalizeItem)),
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}