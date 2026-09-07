import { useRef, useState } from "react";
import { uploadCmsImage } from "../cmsClient";

export default function ProductImages({ images = [], onChange }) {
  const latest = useRef({ images, onChange });
  latest.current = { images, onChange };
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function upload(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length || busy) return;
    setBusy(true);
    const failures = [];
    for (let index = 0; index < files.length; index++) {
      const file = files[index];
      setMessage(`Subiendo ${index + 1} de ${files.length}…`);
      try {
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Usa JPG, PNG o WebP.");
        if (file.size > 5 * 1024 * 1024) throw new Error("Máximo 5 MB por foto.");
        const result = await uploadCmsImage(file);
        const next = [...latest.current.images, result.url];
        latest.current.images = next;
        latest.current.onChange(next);
      } catch (error) {
        failures.push(`${file.name}: ${error.message}`);
      }
    }
    setMessage(failures.length ? failures.join(" · ") : "Fotos añadidas. Guarda y publica para mostrarlas en la tienda.");
    setBusy(false);
  }

  function move(index, delta) {
    const next = [...images];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    onChange(next);
  }

  return <section className="admin-field--wide admin-photo-editor">
    <h3>Fotos del producto</h3>
    <p>La primera foto es la portada. Puedes subir varias a la vez y cambiar su orden.</p>
    <label className="admin-button admin-button--soft">
      {busy ? "Subiendo fotos…" : "Añadir fotos"}
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={upload} hidden />
    </label>
    <p role="status">{message}</p>
    <div className="admin-photo-grid">{images.map((url, index) => <article key={`${url}-${index}`}>
      <img src={url} alt={`Foto ${index + 1}`} />
      <strong>{index === 0 ? "Portada" : `Foto ${index + 1}`}</strong>
      <div>
        <button type="button" disabled={busy || index === 0} onClick={() => move(index, -1)} aria-label={`Mover foto ${index + 1} antes`}>←</button>
        <button type="button" disabled={busy || index === images.length - 1} onClick={() => move(index, 1)} aria-label={`Mover foto ${index + 1} después`}>→</button>
        <button type="button" disabled={busy} onClick={() => onChange(images.filter((_, i) => i !== index))} aria-label={`Quitar foto ${index + 1}`}>Quitar</button>
      </div>
    </article>)}</div>
  </section>;
}
