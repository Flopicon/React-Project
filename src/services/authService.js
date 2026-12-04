import { apiRequest } from "./api";

export async function loginApi(email, password) {
  const response = await apiRequest("/login", {
    method: "POST",
    body: { email, password },
  });

  const user = response?.user ?? response?.data?.user;
  const token = response?.token ?? response?.data?.token;

  if (!user || !token) {
    throw new Error("Invalid authentication response.");
  }

  return {
    ...user,
    token,
  };
}

export async function fetchCurrentUser(token) {
  const response = await apiRequest("/me", {
    token,
  });

  const user =
    response?.user ??
    response?.data?.user ??
    response?.data ??
    response;

  if (!user?.id || !user?.role) {
    throw new Error("Invalid user response.");
  }

  return {
    ...user,
    token,
  };
}

export async function logoutApi(token) {
  return apiRequest("/logout", {
    method: "POST",
    token,
  });
}

export async function registerApi(values) {
  const response = await apiRequest("/register", {
    method: "POST",
    body: {
      name: values.name.trim(),
      email: values.email.trim(),
      password: values.password,
      password_confirmation: values.password_confirmation,
    },
  });

  const user = response?.data?.user;
  const token = response?.data?.token;

  if (!user || !token) {
    throw new Error("Invalid registration response.");
  }

  return {
    ...user,
    token,
  };
}