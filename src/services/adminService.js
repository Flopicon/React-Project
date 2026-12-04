import { apiRequest } from "./api";

const AUTH_KEY = "prettier_auth_user_v1";

export function getAdminToken() {
  let user;

  try {
    user = JSON.parse(localStorage.getItem(AUTH_KEY));
  } catch {
    throw new Error("Invalid authentication session.");
  }

  if (!user?.token || user.role !== "admin") {
    throw new Error("Administrator authentication required.");
  }

  return user.token;
}

export function adminRequest(endpoint, options = {}) {
  return apiRequest(endpoint, {
    ...options,
    token: getAdminToken(),
  });
}

export function withQuery(endpoint, parameters = {}) {
  const params = new URLSearchParams();

  Object.entries(parameters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });

  const query = params.toString();

  return query ? `${endpoint}?${query}` : endpoint;
}

export function unwrapList(response) {
  const list = Array.isArray(response) ? response : response?.data;

  if (!Array.isArray(list)) {
    throw new Error("Unexpected API list response.");
  }

  return list;
}

export async function fetchAllPages(
  endpoint,
  pageSizeKey = "per_page",
  filters = {},
) {
  const records = [];
  let page = 1;

  while (true) {
    const response = await adminRequest(
      withQuery(endpoint, {
        ...filters,
        [pageSizeKey]: 100,
        page,
      }),
    );

    records.push(...unwrapList(response));

    if (Array.isArray(response)) break;

    if (!response.last_page || page >= response.last_page) {
      break;
    }

    page++;
  }

  return records;
}

export const productApi = {
  list: (params) => adminRequest(withQuery("/admin/products", params)),

  show: (id) => adminRequest(`/admin/products/${id}`),

  create: (body) =>
    adminRequest("/admin/products", {
      method: "POST",
      body,
    }),

  update: (id, body) =>
    adminRequest(`/admin/products/${id}`, {
      method: "PUT",
      body,
    }),

  archive: (id) =>
    adminRequest(`/admin/products/${id}/archive`, {
      method: "PATCH",
    }),

  restore: (id) =>
    adminRequest(`/admin/products/${id}/restore`, {
      method: "PATCH",
    }),
};

export const categoryApi = {
  list: () => fetchAllPages("/category", "limit"),

  create: (body) =>
    adminRequest("/category", {
      method: "POST",
      body,
    }),

  update: (id, body) =>
    adminRequest(`/category/${id}`, {
      method: "PUT",
      body,
    }),

  remove: (id) =>
    adminRequest(`/category/${id}`, {
      method: "DELETE",
    }),
};

export const userApi = {
  list: (params) => adminRequest(withQuery("/users", params)),

  create: (body) =>
    adminRequest("/users", {
      method: "POST",
      body,
    }),

  update: (id, body) =>
    adminRequest(`/users/${id}`, {
      method: "PUT",
      body,
    }),

  remove: (id) =>
    adminRequest(`/users/${id}`, {
      method: "DELETE",
    }),
};

export async function fetchProductOptions() {
  const [categories, brands, skinTypes, skinConcerns] = await Promise.all([
    categoryApi.list(),
    fetchAllPages("/brands"),
    fetchAllPages("/skin-types"),
    fetchAllPages("/skin-concerns"),
  ]);

  const toOptions = (records) =>
    records.map((record) => ({
      value: record.id,
      label: record.name,
    }));

  return {
    categories: toOptions(categories),
    brands: toOptions(brands),
    skinTypes: toOptions(skinTypes),
    skinConcerns: toOptions(skinConcerns),
  };
}

export const orderApi = {
  receipt: (id, signal) =>
    adminRequest(`/orders/${id}/payment/receipt`, {
      responseType: "blob",
      signal,
    }),
  list: (params) => adminRequest(withQuery("/orders", params)),

  show: (id) => adminRequest(`/orders/${id}`),

  updateStatus: (id, status) =>
    adminRequest(`/admin/orders/${id}/status`, {
      method: "PATCH",
      body: { status },
    }),

  verifyPayment: (id, receivedAmount) =>
    adminRequest(`/admin/orders/${id}/payment/verify`, {
      method: "POST",
      body: { received_amount: String(receivedAmount) },
    }),

  rejectPayment: (id) =>
    adminRequest(`/admin/orders/${id}/payment/reject`, {
      method: "POST",
    }),

  cancel: (id) =>
    adminRequest(`/admin/orders/${id}/cancel`, {
      method: "POST",
    }),

  refund: (id) =>
    adminRequest(`/admin/orders/${id}/payment/refund`, {
      method: "POST",
      body: { refund_confirmed: true },
    }),
};
export const dashboardApi = {
  get: (signal) =>
    adminRequest("/admin/dashboard", { signal }),
};
export const brandApi = {
  list: () => adminRequest("/brands"),

  create: (body) =>
    adminRequest("/admin/brands", {
      method: "POST",
      body,
    }),

  update: (id, body) =>
    adminRequest(`/admin/brands/${id}`, {
      method: "PUT",
      body,
    }),

  remove: (id) =>
    adminRequest(`/admin/brands/${id}`, {
      method: "DELETE",
    }),
};