import { adminIsConfigured, createSessionToken, credentialsMatch, json, sessionCookie } from "../_auth.js";

export async function POST(request) {
  if (!adminIsConfigured()) {
    return json({ error: "admin_not_configured", message: "El acceso administrador todavía no está configurado." }, { status: 503 });
  }

  const body = await request.json().catch(() => ({}));
  if (!credentialsMatch(body.email, body.password)) {
    return json({ error: "invalid_credentials", message: "Correo o contraseña incorrectos." }, { status: 401 });
  }

  const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
  return json(
    { authenticated: true, user: { email } },
    { headers: { "set-cookie": sessionCookie(createSessionToken(email)) } },
  );
}
