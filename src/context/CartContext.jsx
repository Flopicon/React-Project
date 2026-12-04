import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { App } from "antd";

import {
  fetchAccountCart,
  syncAccountCartItem,
  removeAccountCartItem,
  mergeGuestCartApi,
} from "../services/cartCheckoutService";

const GUEST_CART_KEY = "prettier_guest_cart_v1";
const DELIVERY_FEE = 1;

const CartContext = createContext(null);

function normalizeItem(raw) {
  const stock = Number(raw.stock ?? 0);
  const quantity = Math.max(1, Number(raw.quantity ?? 1));

  return {
    cartItemId: raw.cartItemId ?? null,
    productId: raw.productId ?? raw.product_id ?? raw.id,
    name: raw.name ?? "Unavailable product",
    description: raw.description ?? "",
    price: Number(raw.price ?? 0),
    quantity,
    stock,
    image: raw.image ?? raw.product_image ?? "",
    availabilityStatus:
      raw.availabilityStatus ??
      (stock <= 0
        ? "out_of_stock"
        : quantity > stock
        ? "insufficient_stock"
        : "available"),
    canCheckout:
      raw.canCheckout ??
      (stock > 0 && quantity <= stock),
    isMock: false,
  };
}

function readGuestCart() {
  try {
    const saved = localStorage.getItem(GUEST_CART_KEY);
    const parsed = saved ? JSON.parse(saved) : [];

    return Array.isArray(parsed)
      ? parsed.map(normalizeItem)
      : [];
  } catch {
    return [];
  }
}

function saveGuestCart(items) {
  localStorage.setItem(
    GUEST_CART_KEY,
    JSON.stringify(items)
  );
}

export function CartProvider({
  user,
  authToken,
  onMergeComplete,
  children,
}) {
  const { message } = App.useApp();

  const isAuthenticated = Boolean(user && authToken);
  const isCustomer = isAuthenticated && user.role === "customer";
  const isBlocked = isAuthenticated && !isCustomer;
  const sessionKey = isAuthenticated
    ? authToken
    : "guest";

  const [items, setItems] = useState(() =>
    isAuthenticated ? [] : readGuestCart()
  );

  const [readySession, setReadySession] = useState(
    isAuthenticated ? null : "guest"
  );

  const [loading, setLoading] = useState(isAuthenticated);
  const [merging, setMerging] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [mergeError, setMergeError] = useState(null);
  const [serverTotals, setServerTotals] = useState(null);

  const busyRef = useRef(false);
  const sessionRef = useRef(sessionKey);

  sessionRef.current = sessionKey;

  function applyCart(cart) {
    setItems((cart.items || []).map(normalizeItem));
    setServerTotals(cart.totals || null);
  }

  // Load the correct cart whenever the session changes.
  useEffect(() => {
    let active = true;

    async function initializeCart() {
      setReadySession(null);
      setMergeError(null);
      setServerTotals(null);
      setUpdating(false);

      if (isBlocked) {
        setItems([]);
        setLoading(false);
        setMerging(false);
        setReadySession(sessionKey);
        return;
      }

      if (!isAuthenticated) {
        setItems(readGuestCart());
        setLoading(false);
        setMerging(false);
        setReadySession("guest");
        return;
      }

      setItems([]);
      setLoading(true);

      try {
        let cart = await fetchAccountCart(authToken);

        if (!active) return;

        applyCart(cart);

        const guestItems = readGuestCart();

        if (guestItems.length > 0) {
          setMerging(true);

          cart = await mergeGuestCartApi(
            guestItems,
            cart.items,
            authToken
          );

          if (!active) return;

          localStorage.removeItem(GUEST_CART_KEY);
          onMergeComplete?.(cart);
        }

        if (!active) return;

        applyCart(cart);
        setReadySession(sessionKey);
      } catch (error) {
        if (!active) return;

        setMergeError(
          error.message || "Unable to synchronize cart."
        );
      } finally {
        if (active) {
          setLoading(false);
          setMerging(false);
        }
      }
    }

    initializeCart();

    return () => {
      active = false;
    };
  }, [isAuthenticated, isBlocked, authToken, sessionKey]);

  async function retryMerge() {
    if (
      !isCustomer ||
      busyRef.current ||
      loading ||
      merging
    ) {
      return false;
    }

    const currentSession = sessionKey;

    busyRef.current = true;
    setMerging(true);
    setMergeError(null);

    try {
      let cart = await fetchAccountCart(authToken);

      if (sessionRef.current !== currentSession) {
        return false;
      }

      const guestItems = readGuestCart();

      if (guestItems.length > 0) {
        cart = await mergeGuestCartApi(
          guestItems,
          cart.items,
          authToken
        );
      }

      if (sessionRef.current !== currentSession) {
        return false;
      }

      localStorage.removeItem(GUEST_CART_KEY);

      applyCart(cart);
      setReadySession(currentSession);

      message.success("Cart synchronized successfully.");

      return true;
    } catch (error) {
      if (sessionRef.current === currentSession) {
        setMergeError(
          error.message || "Cart synchronization failed."
        );

        message.error(
          error.message || "Unable to synchronize cart."
        );
      }

      return false;
    } finally {
      busyRef.current = false;

      if (sessionRef.current === currentSession) {
        setMerging(false);
      }
    }
  }

  function canModifyCart() {
    if (isBlocked) {
      message.warning("Please use a customer account to make purchases.");
      return false;
    }
    if (
      loading ||
      merging ||
      busyRef.current ||
      readySession !== sessionKey
    ) {
      message.warning(
        "Please wait for your cart to synchronize."
      );

      return false;
    }

    if (mergeError) {
      message.warning(
        "Please resolve the cart synchronization error first."
      );

      return false;
    }

    return true;
  }

  async function runCartMutation(
    nextItems,
    request
  ) {
    const currentSession = sessionKey;

    busyRef.current = true;
    setUpdating(true);

    try {
      if (isAuthenticated) {
        const cart = await request();

        if (sessionRef.current !== currentSession) {
          return false;
        }

        applyCart(cart);
      } else {
        saveGuestCart(nextItems);
        setItems(nextItems);
        setServerTotals(null);
      }

      return true;
    } catch (error) {
      if (sessionRef.current === currentSession) {
        message.error(
          error.message || "Unable to update cart."
        );

        if (isAuthenticated) {
          try {
            const cart = await fetchAccountCart(authToken);

            if (sessionRef.current === currentSession) {
              applyCart(cart);
            }
          } catch {
            if (sessionRef.current === currentSession) {
              setMergeError(
                "Cart synchronization failed. Please retry."
              );
            }
          }
        }
      }

      return false;
    } finally {
      busyRef.current = false;

      if (sessionRef.current === currentSession) {
        setUpdating(false);
      }
    }
  }

  async function addItem(product, qtyToAdd = 1) {
    if (!canModifyCart()) return false;

    const productId = product.id ?? product.productId;
    const stock = Number(product.stock ?? 0);
    const amount = Number(qtyToAdd);

    if (!Number.isInteger(amount) || amount < 1) {
      return false;
    }

    if (stock <= 0) {
      message.warning("This product is out of stock.");
      return false;
    }

    const existing = items.find(
      (item) =>
        String(item.productId) === String(productId)
    );

    const desiredQuantity =
      (existing?.quantity ?? 0) + amount;

    if (desiredQuantity > stock) {
      message.warning(`Only ${stock} units are available.`);
      return false;
    }

    const updatedItem = normalizeItem({
      ...product,
      cartItemId: existing?.cartItemId,
      productId,
      quantity: desiredQuantity,
      stock,
      availabilityStatus: "available",
      canCheckout: true,
    });

    const nextItems = existing
      ? items.map((item) =>
          String(item.productId) === String(productId)
            ? updatedItem
            : item
        )
      : [...items, updatedItem];

    return runCartMutation(nextItems, () =>
      syncAccountCartItem(updatedItem, authToken)
    );
  }

  async function updateQuantity(productId, nextQty) {
    const quantity = Number(nextQty);

    if (!Number.isInteger(quantity)) {
      return false;
    }

    if (quantity <= 0) {
      return removeItem(productId);
    }

    if (!canModifyCart()) return false;

    const target = items.find(
      (item) =>
        String(item.productId) === String(productId)
    );

    if (!target) return false;

    if (
      target.stock <= 0 ||
      quantity > target.stock ||
      target.availabilityStatus === "unavailable"
    ) {
      message.warning(
        `Only ${target.stock} units are available.`
      );

      return false;
    }

    const updatedItem = normalizeItem({
      ...target,
      quantity,
      availabilityStatus: "available",
      canCheckout: true,
    });

    const nextItems = items.map((item) =>
      String(item.productId) === String(productId)
        ? updatedItem
        : item
    );

    return runCartMutation(nextItems, () =>
      syncAccountCartItem(updatedItem, authToken)
    );
  }

  async function removeItem(productId) {
    if (!canModifyCart()) return false;

    const nextItems = items.filter(
      (item) =>
        String(item.productId) !== String(productId)
    );

    return runCartMutation(nextItems, () =>
      removeAccountCartItem(productId, authToken)
    );
  }

  function clearCartLocal() {
    setItems([]);
    setServerTotals(null);

    if (!isAuthenticated) {
      localStorage.removeItem(GUEST_CART_KEY);
    }
  }

  const visibleItems =
    !isBlocked && readySession === sessionKey ? items : [];

  const computed = useMemo(() => {
    const localSubtotal = visibleItems.reduce(
      (sum, item) =>
        sum + Number(item.price) * Number(item.quantity),
      0
    );

    const totalCount = visibleItems.reduce(
      (sum, item) => sum + Number(item.quantity),
      0
    );

    const subtotal = Number(
      serverTotals?.subtotal ?? localSubtotal.toFixed(2)
    );

    const deliveryFee =
      visibleItems.length > 0
        ? Number(
            serverTotals?.delivery_fee ?? DELIVERY_FEE
          )
        : 0;

    const total = Number(
      serverTotals?.total ??
        (subtotal + deliveryFee).toFixed(2)
    );

    return {
      totalCount,
      subtotal,
      deliveryFee,
      total,
    };
  }, [visibleItems, serverTotals]);

  const hasUnavailableItems = visibleItems.some(
    (item) => !item.canCheckout
  );

  const canCheckout =
    !isBlocked &&
    visibleItems.length > 0 &&
    !loading &&
    !merging &&
    !updating &&
    !mergeError &&
    !hasUnavailableItems &&
    readySession === sessionKey;

  const value = {
    items: visibleItems,
    loading,
    merging,
    updating,
    mergeError,
    isAuthenticated,
    isBlocked,
    hasUnavailableItems,
    canCheckout,
    ...computed,
    addItem,
    updateQuantity,
    removeItem,
    retryMerge,
    refreshCart: retryMerge,
    clearCartLocal,
    setServerTotals,
    setItems: (next) =>
      setItems(next.map(normalizeItem)),
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);

  if (!ctx) {
    throw new Error(
      "useCart must be used within CartProvider"
    );
  }

  return ctx;
}