// src/services/cartCheckoutService.js
const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const USE_MOCK_FALLBACK = import.meta.env.VITE_USE_MOCK_SHOP !== "false";

const MOCK_ADDRESSES_KEY = "prettier_mock_addresses_v1";
const MOCK_ORDERS_KEY = "prettier_mock_orders_v1";

function authHeaders(token) {
  return {
    "Content-Type": "application/json",
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage error
  }
}

export async function fetchAccountCart(token) {
  if (!API_BASE) {
    return { items: [], totals: null, isMock: true };
  }
  const res = await fetch(`${API_BASE}/cart`, { headers: authHeaders(token) });
  if (!res.ok) throw new Error(`Cart load failed (${res.status})`);
  const data = await res.json();
  return {
    items: Array.isArray(data) ? data : data.items || data.data || [],
    totals: data.totals || null,
    isMock: false,
  };
}

export async function syncAccountCartItem(item, token) {
  if (!API_BASE || USE_MOCK_FALLBACK) {
    return { items: null, totals: null, isMock: true };
  }
  const res = await fetch(`${API_BASE}/cartItem`, {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify({
      product_id: item.productId,
      quantity: item.quantity,
    }),
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.message || "Could not update item in cart.");
  }
  return res.json();
}

export async function removeAccountCartItem(productId, token) {
  if (!API_BASE || USE_MOCK_FALLBACK) {
    return { items: null, totals: null, isMock: true };
  }
  const res = await fetch(`${API_BASE}/cartItem/${productId}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
  if (!res.ok) {
    throw new Error("Could not remove item from cart.");
  }
  return res.json();
}

export async function mergeGuestCartApi(guestItems, accountItems, token) {
  if (!API_BASE || USE_MOCK_FALLBACK) {
    // Deterministic local merge: combine quantities by productId, clamped to stock
    const map = new Map();
    for (const entry of [...(accountItems || []), ...(guestItems || [])]) {
      const id = String(entry.productId ?? entry.id);
      const prev = map.get(id);
      const stock =
        entry.stock !== undefined && entry.stock !== null
          ? Number(entry.stock)
          : Infinity;
      const combinedQty = (prev ? prev.quantity : 0) + Number(entry.quantity || 1);
      map.set(id, {
        ...prev,
        ...entry,
        productId: entry.productId ?? entry.id,
        quantity: stock > 0 ? Math.min(combinedQty, stock) : combinedQty,
        isMock: true,
      });
    }
    return { items: Array.from(map.values()), totals: null, isMock: true };
  }

  const res = await fetch(`${API_BASE}/cart/merge`, {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify({
      items: guestItems.map((i) => ({
        product_id: i.productId,
        quantity: i.quantity,
      })),
    }),
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.message || "Cart merge failed.");
  }
  return res.json();
}

export async function fetchSavedAddresses(token) {
  if (!API_BASE || USE_MOCK_FALLBACK) {
    return readJson(MOCK_ADDRESSES_KEY, [
      {
        id: "mock-addr-1",
        recipient: "Sophea Chin",
        phone: "012345678",
        province_city: "Phnom Penh",
        district_khan: "Chamkar Mon",
        commune_sangkat: "Tonle Bassac",
        street: "Street 240",
        house_number: "#18B",
        instructions: "Call on arrival",
        maps_link: "",
        is_default: true,
        isMock: true,
      },
    ]);
  }
  const res = await fetch(`${API_BASE}/address`, { headers: authHeaders(token) });
  if (!res.ok) throw new Error("Failed to load addresses.");
  const data = await res.json();
  return Array.isArray(data) ? data : data.data || [];
}

export async function createSavedAddress(address, token) {
  if (!API_BASE || USE_MOCK_FALLBACK) {
    const current = readJson(MOCK_ADDRESSES_KEY, []);
    const nextItem = {
      ...address,
      id: `mock-addr-${Date.now()}`,
      is_default: address.is_default || current.length === 0,
      isMock: true,
    };
    const updated = nextItem.is_default
      ? [...current.map((a) => ({ ...a, is_default: false })), nextItem]
      : [...current, nextItem];
    writeJson(MOCK_ADDRESSES_KEY, updated);
    return nextItem;
  }

  const res = await fetch(`${API_BASE}/address`, {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(address),
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.message || "Failed to save address.");
  }
  return res.json();
}

export async function createOrderApi({ items, address, paymentMethod }, token) {
  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price) * Number(item.quantity),
    0
  );
  const deliveryFee = 1.0;
  const total = Number((subtotal + deliveryFee).toFixed(2));

  if (!API_BASE || USE_MOCK_FALLBACK) {
    const order = {
      id: `ORD-${Date.now()}`,
      reference: `PRT-${Math.floor(100000 + Math.random() * 900000)}`,
      items,
      address,
      payment_method: paymentMethod, // 'COD' | 'KHQR'
      payment_status: "Unpaid", // Separate from order status; never auto-paid on client
      order_status: "Pending",
      subtotal: Number(subtotal.toFixed(2)),
      delivery_fee: deliveryFee,
      total,
      khqr:
        paymentMethod === "KHQR"
          ? {
              amount: total,
              reference: `KHQR-${Date.now()}`,
              qr_image_url: "", // Lead provides real dynamic/static QR URL
              is_mock_placeholder: true,
            }
          : null,
      created_at: new Date().toISOString(),
      isMock: true,
    };

    const existingOrders = readJson(MOCK_ORDERS_KEY, []);
    writeJson(MOCK_ORDERS_KEY, [order, ...existingOrders]);
    return order;
  }

  const res = await fetch(`${API_BASE}/orders`, {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify({
      payment_method: paymentMethod,
      address_id: address.id,
      address,
      items: items.map((i) => ({
        product_id: i.productId,
        quantity: i.quantity,
      })),
    }),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(
      errBody.message || "Checkout failed. Please check stock or price updates."
    );
  }
  return res.json();
}

export async function uploadKhqrReceiptApi(orderId, file, token) {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  const maxBytes = 5 * 1024 * 1024; // 5MB

  if (!allowedTypes.includes(file.type)) {
    throw new Error("Only JPG, PNG, or WEBP receipt images are allowed.");
  }
  if (file.size > maxBytes) {
    throw new Error("Receipt image must be 5MB or smaller.");
  }

  if (!API_BASE || USE_MOCK_FALLBACK) {
    return {
      order_id: orderId,
      payment_status: "Pending Verification",
      receipt_uploaded: true,
      isMock: true,
    };
  }

  const formData = new FormData();
  formData.append("receipt", file);

  const res = await fetch(`${API_BASE}/orders/${orderId}/receipt`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.message || "Receipt upload rejected.");
  }
  return res.json();
}