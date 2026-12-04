export const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:8001/api"
).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, status, errors = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

export async function apiRequest(
  endpoint,
  {
    method = "GET",
    token,
    body,
    headers = {},
    signal,
    responseType = "json",
  } = {}
) {
  const isFormData = body instanceof FormData;

  const requestHeaders = new Headers({
    Accept: "application/json",
    ...(body !== undefined && !isFormData
      ? { "Content-Type": "application/json" }
      : {}),
    ...(token
      ? { Authorization: `Bearer ${token}` }
      : {}),
    ...headers,
  });

  if (isFormData) {
    requestHeaders.delete("Content-Type");
  }

  const response = await fetch(
    `${API_BASE}/${endpoint.replace(/^\/+/, "")}`,
    {
      method,
      headers: requestHeaders,
      ...(body !== undefined
        ? {
            body: isFormData
              ? body
              : JSON.stringify(body),
          }
        : {}),
      signal,
    }
  );

  if (response.ok && responseType === "blob") {
    return response.blob();
  }

  const data =
    response.status === 204
      ? null
      : await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      data?.message || `Request failed (${response.status})`,
      response.status,
      data?.errors || {}
    );
  }

  return data;
}