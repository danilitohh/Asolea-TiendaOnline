import React, { lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "../styles.css";

const AdminApp = lazy(() => import("./AdminApp"));

const isAdminRoute = window.location.pathname === "/admin" || window.location.pathname.startsWith("/admin/");

if (isAdminRoute) {
  document.title = "Asolea · Administrador";
  const manifest = document.createElement("link");
  manifest.rel = "manifest";
  manifest.href = "/admin/manifest.webmanifest";
  document.head.appendChild(manifest);
  const touchIcon = document.createElement("link");
  touchIcon.rel = "apple-touch-icon";
  touchIcon.href = "/admin/icon-192.png";
  document.head.appendChild(touchIcon);
  const appleMode = document.createElement("meta");
  appleMode.name = "apple-mobile-web-app-capable";
  appleMode.content = "yes";
  document.head.appendChild(appleMode);
  if ("serviceWorker" in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register("/admin/sw.js", { scope: "/admin" }).catch(() => {});
  }
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {isAdminRoute ? (
      <Suspense fallback={<div className="admin-app-loading" role="status">Cargando el panel…</div>}>
        <AdminApp />
      </Suspense>
    ) : <App />}
  </React.StrictMode>,
);
