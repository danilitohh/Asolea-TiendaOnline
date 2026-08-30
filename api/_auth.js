import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "asolea_admin_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 8;

function encode(value) {
  return Buffer.from(value).toString("base64url");
}

function decode(value) {
  return Buffer.from(value, "base64url").toString("utf8");
}

function sign(value) {
  return createHmac("sha256", process.env.ADMIN_SESSION_SECRET || "").update(value).digest("base64url");
}

function safeEqual(left, right) {
  const leftBuffer = Buffer.from(String(left));
  const rightBuffer = Buffer.from(String(right));
  if (leftBuffer.length !== rightBuffer.length) return false;
  return timingSafeEqual(leftBuffer, rightBuffer);
}

export function adminIsConfigured() {
  return Boolean(
    process.env.ADMIN_EMAIL &&
      process.env.ADMIN_PASSWORD &&
      process.env.ADMIN_SESSION_SECRET &&
      process.env.ADMIN_SESSION_SECRET.length >= 32,
  );
}

export function credentialsMatch(email, password) {
  if (!adminIsConfigured()) return false;
  return safeEqual(String(email || "").trim().toLowerCase(), process.env.ADMIN_EMAIL.trim().toLowerCase()) &&
    safeEqual(String(password || ""), process.env.ADMIN_PASSWORD);
}

export function createSessionToken(email) {
  const payload = encode(JSON.stringify({ email, exp: Math.floor(Date.now() / 1000) + SESSION_DURATION_SECONDS }));
  return `${payload}.${sign(payload)}`;
}

export function readSession(request) {
  if (!adminIsConfigured()) return null;
  const cookieHeader = request.headers.get("cookie") || "";
  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  if (!cookie) return null;

  const token = decodeURIComponent(cookie.slice(SESSION_COOKIE.length + 1));
  const [payload, signature] = token.split(".");
  if (!payload || !signature || !safeEqual(signature, sign(payload))) return null;

  try {
    const session = JSON.parse(decode(payload));
    if (!session.email || !session.exp || session.exp <= Math.floor(Date.now() / 1000)) return null;
    if (!safeEqual(session.email.toLowerCase(), process.env.ADMIN_EMAIL.trim().toLowerCase())) return null;
    return { email: session.email };
  } catch {
    return null;
  }
}

export function sessionCookie(token) {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_DURATION_SECONDS}`;
}

export function clearSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

export function json(data, init = {}) {
  return Response.json(data, {
    ...init,
    headers: {
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...(init.headers || {}),
    },
  });
}

export function requireAdmin(request) {
  const user = readSession(request);
  if (!user) return { user: null, response: json({ error: "unauthorized", message: "Tu sesión venció. Ingresa nuevamente." }, { status: 401 }) };
  return { user, response: null };
}
