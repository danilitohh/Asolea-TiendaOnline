import { del, list, put } from "@vercel/blob";
import { json, requireAdmin } from "./_auth.js";

const CONTENT_PATH = "asolea/cms/content.json";
const CONTENT_PREFIX = "asolea/cms/content";
const MAX_CONTENT_BYTES = 1_500_000;

function storageConfigured() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

async function findContentBlob() {
  const result = await list({ prefix: CONTENT_PREFIX, limit: 50 });
  return result.blobs.sort((left, right) => new Date(right.uploadedAt) - new Date(left.uploadedAt))[0] || null;
}

export async function GET() {
  if (!storageConfigured()) {
    return json({ content: null, storageConfigured: false });
  }

  try {
    const blob = await findContentBlob();
    if (!blob) return json({ content: null, storageConfigured: true });
    const response = await fetch(blob.url, { cache: "no-store" });
    if (!response.ok) throw new Error("No se pudo leer el contenido guardado.");
    return json({ content: await response.json(), storageConfigured: true });
  } catch (error) {
    return json({ error: "content_read_failed", message: error.message }, { status: 500 });
  }
}

export async function PUT(request) {
  const auth = requireAdmin(request);
  if (auth.response) return auth.response;
  if (!storageConfigured()) {
    return json({ error: "storage_not_configured", message: "Conecta una base de Vercel Blob al proyecto antes de publicar cambios." }, { status: 503 });
  }

  const declaredSize = Number(request.headers.get("content-length") || 0);
  if (declaredSize > MAX_CONTENT_BYTES) {
    return json({ error: "content_too_large", message: "El contenido supera el tamaño permitido." }, { status: 413 });
  }

  const body = await request.json().catch(() => null);
  const content = body?.content;
  if (!content || typeof content !== "object" || !Array.isArray(content.sections) || !Array.isArray(content.products)) {
    return json({ error: "invalid_content", message: "La estructura del contenido no es válida." }, { status: 400 });
  }

  const serialized = JSON.stringify({ ...content, schemaVersion: 2, updatedAt: new Date().toISOString() });
  if (Buffer.byteLength(serialized, "utf8") > MAX_CONTENT_BYTES) {
    return json({ error: "content_too_large", message: "El contenido supera el tamaño permitido." }, { status: 413 });
  }

  try {
    const blob = await put(CONTENT_PATH, serialized, {
      access: "public",
      addRandomSuffix: true,
      contentType: "application/json; charset=utf-8",
      cacheControlMaxAge: 60,
    });
    const previous = await list({ prefix: CONTENT_PREFIX, limit: 50 });
    const staleUrls = previous.blobs.filter((item) => item.url !== blob.url).map((item) => item.url);
    if (staleUrls.length) await del(staleUrls);
    return json({ saved: true, url: blob.url });
  } catch (error) {
    return json({ error: "content_write_failed", message: error.message }, { status: 500 });
  }
}
