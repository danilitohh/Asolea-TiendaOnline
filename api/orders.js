import { del, list, put } from "@vercel/blob";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { json, requireAdmin } from "./_auth.js";

const ORDERS_PATH = "asolea/orders/registry.json";
const ORDERS_PREFIX = "asolea/orders/registry";
const CONTENT_PREFIX = "asolea/cms/content";
const MAX_ORDER_BYTES = 50_000;
const MAX_STORED_ORDERS = 500;
const ALLOWED_STATUSES = new Set(["pending_verification", "paid", "shipped", "cancelled"]);

function storageConfigured() {
  const encryptionSecret = process.env.ORDERS_ENCRYPTION_KEY || process.env.ADMIN_SESSION_SECRET;
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN && encryptionSecret?.length >= 32);
}

async function latestBlob(prefix) {
  const result = await list({ prefix, limit: 1000 });
  return result.blobs.sort((left, right) => new Date(right.uploadedAt) - new Date(left.uploadedAt))[0] || null;
}

async function readJson(prefix, fallback) {
  const blob = await latestBlob(prefix);
  if (!blob) return fallback;
  const response = await fetch(blob.url, { cache: "no-store" });
  if (!response.ok) throw new Error("No se pudo leer la información guardada.");
  return response.json();
}

function encryptionKey() {
  return createHash("sha256").update(process.env.ORDERS_ENCRYPTION_KEY || process.env.ADMIN_SESSION_SECRET || "").digest();
}

function encryptOrders(orders) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(orders), "utf8"), cipher.final()]);
  return JSON.stringify({ version: 1, iv: iv.toString("base64url"), tag: cipher.getAuthTag().toString("base64url"), data: encrypted.toString("base64url") });
}

function decryptOrders(payload) {
  if (Array.isArray(payload)) return payload;
  if (!payload?.iv || !payload?.tag || !payload?.data) return [];
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(payload.iv, "base64url"));
  decipher.setAuthTag(Buffer.from(payload.tag, "base64url"));
  const decrypted = Buffer.concat([decipher.update(Buffer.from(payload.data, "base64url")), decipher.final()]);
  return JSON.parse(decrypted.toString("utf8"));
}

async function readOrders() {
  return decryptOrders(await readJson(ORDERS_PREFIX, []));
}

async function saveOrders(orders) {
  const blob = await put(ORDERS_PATH, encryptOrders(orders.slice(0, MAX_STORED_ORDERS)), {
    access: "public",
    addRandomSuffix: true,
    contentType: "application/json; charset=utf-8",
    cacheControlMaxAge: 60,
  });
  const previous = await list({ prefix: ORDERS_PREFIX, limit: 1000 });
  const staleUrls = previous.blobs.filter((item) => item.url !== blob.url).map((item) => item.url);
  if (staleUrls.length) await del(staleUrls);
}

function cleanText(value, maxLength = 300) {
  return String(value || "").trim().slice(0, maxLength);
}

function productStock(product) {
  if (Number.isFinite(Number(product?.stock))) return Math.max(0, Number(product.stock));
  return product?.status === "available" ? (String(product.availability).includes("Últimas") ? 3 : 10) : 0;
}

function createOrderId() {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  return `ASO-${date}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

export async function GET(request) {
  const auth = requireAdmin(request);
  if (auth.response) return auth.response;
  if (!storageConfigured()) return json({ orders: [], storageConfigured: false });

  try {
    const orders = await readOrders();
    return json({ orders: Array.isArray(orders) ? orders : [], storageConfigured: true });
  } catch (error) {
    return json({ error: "orders_read_failed", message: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  if (!storageConfigured()) {
    return json({ error: "storage_not_configured", message: "El registro de pedidos todavía no está disponible." }, { status: 503 });
  }

  const declaredSize = Number(request.headers.get("content-length") || 0);
  if (declaredSize > MAX_ORDER_BYTES) return json({ error: "order_too_large", message: "El pedido supera el tamaño permitido." }, { status: 413 });

  const body = await request.json().catch(() => null);
  const customer = body?.customer || {};
  const requestedItems = Array.isArray(body?.items) ? body.items.slice(0, 25) : [];
  const requiredCustomerFields = ["name", "phone", "email", "city", "address"];
  if (!requestedItems.length || requiredCustomerFields.some((field) => !cleanText(customer[field]))) {
    return json({ error: "invalid_order", message: "Completa los datos de contacto, envío y productos." }, { status: 400 });
  }

  try {
    const content = await readJson(CONTENT_PREFIX, null);
    if (!content || !Array.isArray(content.products)) {
      return json({ error: "catalog_unavailable", message: "No pudimos verificar el catálogo. Intenta nuevamente." }, { status: 503 });
    }

    const productsById = new Map(content.products.map((product) => [product.id, product]));
    const requestedByProduct = new Map();
    const items = requestedItems.map((requested) => {
      const product = productsById.get(cleanText(requested.productId, 120));
      const qty = Math.max(1, Math.min(99, Math.floor(Number(requested.qty) || 1)));
      if (!product || product.status !== "available" || typeof product.price !== "number" || productStock(product) <= 0) {
        const unavailableError = new Error("Uno de los productos ya no está disponible. Actualiza el carrito e intenta nuevamente.");
        unavailableError.status = 409;
        throw unavailableError;
      }
      requestedByProduct.set(product.id, (requestedByProduct.get(product.id) || 0) + qty);
      return {
        productId: product.id,
        name: cleanText(product.name, 160),
        size: cleanText(requested.size, 40),
        color: cleanText(requested.color, 60),
        qty,
        unitPrice: product.price,
        lineTotal: product.price * qty,
      };
    });

    for (const [productId, qty] of requestedByProduct) {
      if (qty > productStock(productsById.get(productId))) {
        return json({ error: "insufficient_stock", message: `Ya no hay suficientes unidades de ${productsById.get(productId).name}.` }, { status: 409 });
      }
    }

    const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const shippingFee = Math.max(0, Number(content.payment?.shippingFee) || 0);
    const now = new Date().toISOString();
    const order = {
      id: createOrderId(),
      status: "pending_verification",
      createdAt: now,
      updatedAt: now,
      customer: {
        name: cleanText(customer.name, 120),
        phone: cleanText(customer.phone, 40),
        email: cleanText(customer.email, 160),
        city: cleanText(customer.city, 100),
        address: cleanText(customer.address, 240),
        notes: cleanText(customer.notes, 600),
      },
      items,
      subtotal,
      shippingFee,
      total: subtotal + shippingFee,
      adminNotes: "",
    };

    const orders = await readOrders();
    await saveOrders([order, ...(Array.isArray(orders) ? orders : [])]);
    return json({ created: true, order }, { status: 201 });
  } catch (error) {
    return json({ error: "order_create_failed", message: error.message }, { status: error.status || 500 });
  }
}

export async function PATCH(request) {
  const auth = requireAdmin(request);
  if (auth.response) return auth.response;
  if (!storageConfigured()) return json({ error: "storage_not_configured", message: "El registro de pedidos no está configurado." }, { status: 503 });

  const body = await request.json().catch(() => null);
  const id = cleanText(body?.id, 80);
  const status = cleanText(body?.status, 40);
  if (!id || !ALLOWED_STATUSES.has(status)) return json({ error: "invalid_update", message: "Selecciona un estado válido." }, { status: 400 });

  try {
    const orders = await readOrders();
    const index = orders.findIndex((order) => order.id === id);
    if (index < 0) return json({ error: "order_not_found", message: "No encontramos ese pedido." }, { status: 404 });
    const updated = {
      ...orders[index],
      status,
      adminNotes: cleanText(body?.adminNotes ?? orders[index].adminNotes, 800),
      updatedAt: new Date().toISOString(),
    };
    const nextOrders = [...orders];
    nextOrders[index] = updated;
    await saveOrders(nextOrders);
    return json({ saved: true, order: updated });
  } catch (error) {
    return json({ error: "order_update_failed", message: error.message }, { status: 500 });
  }
}
