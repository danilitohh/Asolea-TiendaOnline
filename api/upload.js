import { put } from "@vercel/blob";
import { json, requireAdmin } from "./_auth.js";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export async function POST(request) {
  const auth = requireAdmin(request);
  if (auth.response) return auth.response;
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return json({ error: "storage_not_configured", message: "Conecta una base de Vercel Blob para subir imágenes." }, { status: 503 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return json({ error: "missing_file", message: "Selecciona una imagen válida." }, { status: 400 });
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    return json({ error: "invalid_file_type", message: "Usa una imagen JPG, PNG o WEBP." }, { status: 400 });
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return json({ error: "file_too_large", message: "La imagen debe pesar máximo 5 MB." }, { status: 413 });
  }

  const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "imagen.jpg";
  try {
    const blob = await put(`asolea/uploads/${safeName}`, file, {
      access: "public",
      addRandomSuffix: true,
      contentType: file.type,
    });
    return json({ url: blob.url, pathname: blob.pathname });
  } catch (error) {
    return json({ error: "upload_failed", message: error.message }, { status: 500 });
  }
}
