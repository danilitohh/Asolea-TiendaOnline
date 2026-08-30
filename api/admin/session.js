import { adminIsConfigured, json, readSession } from "../_auth.js";

export function GET(request) {
  const configured = adminIsConfigured();
  const user = configured ? readSession(request) : null;
  return json({ configured, authenticated: Boolean(user), user });
}
