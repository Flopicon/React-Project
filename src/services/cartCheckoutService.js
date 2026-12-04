import { apiRequest } from "./api";
import { getProductImageUrl } from "./productImageService";

function requireToken(token) {
  if (!token) {
    throw new Error("Please log in to continue.");
  }
}

function normalizeCartItem(item) {
  const product = item.product || {};

  return {
    cartItemId: item.id,
    productId: item.product_id,
    name: product.name || "Unavailable product",
    description: product.description || "",
    price: Number(product.price ?? 0),
    quantity: Number(item.quantity),
    stock: Number(item.available_stock ?? product.stock ?? 0),
    image: getProductImageUrl(product.product_image),
    availabilityStatus: item.availability_status,
    canCheckout: Boolean(item.can_checkout),
    isMock: false,
  };
}

function normalizeCart(items) {
  return {
    items: items.map(normalizeCartItem),
    totals: null,
    isMock: false,
  };
}

function normalizeAddress(address) {
  return {
    ...address,
    recipient: address.recipient_name,
    province_city: address.province,
    district_khan: address.city,
    commune_sangkat: "",
    street: address.address_line,
    house_number: "",
    isMock: false,
  };
}

function normalizeOrder(order) {
  const payment = order.payments || {};
  const address = order.delivery_address;

  return {
    ...order,
    reference: `PRT-${order.id}`,
    items: (order.order_items || []).map((item) => ({
      id: item.id,
      productId: item.product_id,
      name: item.product_name,
      price: Number(item.price),
      quantity: Number(item.quantity),
    })),
    address: address ? normalizeAddress(address) : null,
    subtotal: Number(order.subtotal),
    delivery_fee: Number(order.delivery_fee),
    total: Number(order.total_amount),
    payment_method:
      payment.payment_method === "qr" ? "khqr" : payment.payment_method,
    payment_status: payment.payment_status,
    order_status: order.status,
    payment_submitted_at: payment.payment_submitted_at,
    expires_at: payment.expires_at,
    has_receipt: Boolean(payment.has_receipt),
    isMock: false,
  };
}

// Retrieve authenticated customer's cart
export async function fetchAccountCart(token) {
  requireToken(token);

  const data = await apiRequest("/cartItem", {
    token,
  });

  return normalizeCart(data);
}

// Set the desired quantity of a cart item
export async function syncAccountCartItem(item, token) {
  requireToken(token);

  const currentCart = await fetchAccountCart(token);

  const existing = currentCart.items.find(
    (entry) => String(entry.productId) === String(item.productId),
  );

  if (existing) {
    await apiRequest(`/cartItem/${existing.cartItemId}`, {
      method: "PUT",
      token,
      body: {
        quantity: Number(item.quantity),
      },
    });
  } else {
    await apiRequest("/cartItem", {
      method: "POST",
      token,
      body: {
        product_id: Number(item.productId),
        quantity: Number(item.quantity),
      },
    });
  }

  return fetchAccountCart(token);
}

// Remove a product from the account cart
export async function removeAccountCartItem(productId, token) {
  requireToken(token);

  const currentCart = await fetchAccountCart(token);

  const existing = currentCart.items.find(
    (entry) => String(entry.productId) === String(productId),
  );

  if (existing) {
    await apiRequest(`/cartItem/${existing.cartItemId}`, {
      method: "DELETE",
      token,
    });
  }

  return fetchAccountCart(token);
}

// Merge guest cart into authenticated account
const pendingMerges = new Map();

export async function mergeGuestCartApi(guestItems, accountItems, token) {
  requireToken(token);

  if (!guestItems.length) {
    return fetchAccountCart(token);
  }

  if (pendingMerges.has(token)) {
    return pendingMerges.get(token);
  }

  const request = (async () => {
    const result = await apiRequest("/cart/merge", {
      method: "POST",
      token,
      body: {
        items: guestItems.map((item) => ({
          product_id: Number(item.productId),
          quantity: Number(item.quantity),
        })),
      },
    });

    return normalizeCart(result.items);
  })();

  pendingMerges.set(token, request);

  try {
    return await request;
  } finally {
    pendingMerges.delete(token);
  }
}

// Retrieve saved delivery addresses
export async function fetchSavedAddresses(token) {
  requireToken(token);

  const data = await apiRequest("/address", {
    token,
  });

  return data.map(normalizeAddress);
}

// Create a delivery address
export async function createSavedAddress(address, token) {
  requireToken(token);

  const addressLine = [
    address.house_number,
    address.street,
    address.commune_sangkat,
  ]
    .filter((value) => value?.trim())
    .join(", ");

  const data = await apiRequest("/address", {
    method: "POST",
    token,
    body: {
      recipient_name: address.recipient,
      phone: address.phone,
      address_line: addressLine,
      city: address.district_khan,
      province: address.province_city,
      postal_code: address.postal_code,
      is_default: Boolean(address.is_default),
    },
  });

  return normalizeAddress(data);
}

// Create an order using the server-side cart
export async function createOrderApi({ address, paymentMethod }, token) {
  requireToken(token);

  const method = paymentMethod === "khqr" ? "qr" : paymentMethod;

  if (!["qr", "cod"].includes(method)) {
    throw new Error("Invalid payment method.");
  }

  const result = await apiRequest("/checkout", {
    method: "POST",
    token,
    body: {
      address_id: Number(address.id),
      payment_method: method,
    },
  });

  return normalizeOrder(result.data);
}

// Submit QR payment receipt
export async function uploadKhqrReceiptApi(orderId, file, token) {
  requireToken(token);

  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  if (!file || !allowedTypes.includes(file.type)) {
    throw new Error("Only JPG, JPEG, PNG or WEBP receipt images are allowed.");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Receipt image must not exceed 5 MB.");
  }

  const formData = new FormData();
  formData.append("receipt", file);

  const result = await apiRequest(`/orders/${orderId}/payment/submit`, {
    method: "POST",
    token,
    body: formData,
  });

  return normalizeOrder(result.data);
}

// Retrieve customer order history
export async function fetchCustomerOrders(token, page = 1, limit = 10) {
  requireToken(token);

  const result = await apiRequest(`/orders?page=${page}&limit=${limit}`, {
    token,
  });

  return {
    orders: result.data.map(normalizeOrder),
    pagination: {
      currentPage: result.current_page,
      lastPage: result.last_page,
      perPage: result.per_page,
      total: result.total,
    },
  };
}

// Retrieve a specific customer order
export async function fetchCustomerOrder(orderId, token) {
  requireToken(token);

  const result = await apiRequest(`/orders/${orderId}`, {
    token,
  });

  return normalizeOrder(result.data ?? result);
}

// Cancel an eligible order
export async function cancelCustomerOrder(orderId, token) {
  requireToken(token);

  const result = await apiRequest(`/orders/${orderId}/cancel`, {
    method: "POST",
    token,
  });

  return normalizeOrder(result.data);
}

// Download a customer's payment receipt
export async function downloadCustomerReceipt(orderId, token) {
  requireToken(token);

  return apiRequest(`/orders/${orderId}/payment/receipt`, {
    token,
    responseType: "blob",
  });
}
