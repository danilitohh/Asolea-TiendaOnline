import { normalizeCmsContent } from "./cmsDefaults";

async function parseResponse(response) {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || payload.error || "No se pudo completar la operación.");
  }
  return payload;
}

export async function loadCmsContent() {
  const response = await fetch("/api/content", { cache: "no-store" });
  const payload = await parseResponse(response);
  return normalizeCmsContent(payload.content);
}

export async function saveCmsContent(content) {
  const response = await fetch("/api/content", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ content }),
  });
  return parseResponse(response);
}

export async function loadAdminSession() {
  const response = await fetch("/api/admin/session", { cache: "no-store" });
  return parseResponse(response);
}

export async function loginAdmin(email, password) {
  const response = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return parseResponse(response);
}

export async function logoutAdmin() {
  const response = await fetch("/api/admin/logout", { method: "POST" });
  return parseResponse(response);
}

export async function uploadCmsImage(file) {
  const form = new FormData();
  form.append("file", file);
  const response = await fetch("/api/upload", { method: "POST", body: form });
  return parseResponse(response);
}

export async function createOrder(order) {
  const response = await fetch("/api/orders", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(order),
  });
  return parseResponse(response);
}

export async function loadOrders() {
  const response = await fetch("/api/orders", { cache: "no-store" });
  return parseResponse(response);
}

export async function updateOrder(id, status, adminNotes = "") {
  const response = await fetch("/api/orders", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ id, status, adminNotes }),
  });
  return parseResponse(response);
}
