import { useEffect, useState } from "react";

export default function AdminInstall() {
  const [prompt, setPrompt] = useState(null);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    setInstalled(window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true);
    const ready = event => { event.preventDefault(); setPrompt(event); };
    const done = () => { setInstalled(true); setPrompt(null); };
    window.addEventListener("beforeinstallprompt", ready);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("beforeinstallprompt", ready);
      window.removeEventListener("appinstalled", done);
    };
  }, []);
  if (installed) return null;
  return <aside className="admin-install">
    {prompt ? <button type="button" className="admin-button admin-button--soft" onClick={async () => {
      await prompt.prompt();
      await prompt.userChoice;
      setPrompt(null);
    }}>Instalar Asolea Admin</button> : <p>Para usar el panel como app, abre el menú del navegador y elige “Añadir a pantalla de inicio”. En iPhone está en Compartir, dentro de Safari.</p>}
    <small>Necesitas conexión para cargar y publicar cambios.</small>
  </aside>;
}
