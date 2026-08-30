import { clearSessionCookie, json } from "../_auth.js";

export function POST() {
  return json({ authenticated: false }, { headers: { "set-cookie": clearSessionCookie() } });
}
