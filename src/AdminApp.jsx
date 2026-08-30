import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  ClipboardList,
  ChevronRight,
  CirclePlus,
  Eye,
  EyeOff,
  CreditCard,
  ImagePlus,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Package,
  Plus,
  RefreshCcw,
  Save,
  Settings,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  DEFAULT_CMS_CONTENT,
  SECTION_TYPES,
  cloneCmsContent,
  createCmsId,
  createSection,
  normalizeCmsContent,
} from "./cmsDefaults";
import {
  loadAdminSession,
  loadCmsContent,
  loginAdmin,
  logoutAdmin,
  saveCmsContent,
  uploadCmsImage,
  loadOrders,
  updateOrder,
} from "./cmsClient";
import { ASOLEA_ASSETS, formatMoney } from "./data";
import "./admin.css";

function Field({ label, hint, children, wide = false }) {
  return (
    <label className={`admin-field ${wide ? "admin-field--wide" : ""}`}>
      <span className="admin-field__label">{label}</span>
      {children}
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

function TextField({ label, value = "", onChange, multiline = false, rows = 4, type = "text", hint, wide }) {
  return (
    <Field label={label} hint={hint} wide={wide}>
      {multiline ? (
        <textarea value={value} rows={rows} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input type={type} value={value} onChange={(event) => onChange(event.target.value)} />
      )}
    </Field>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <button
      className={`admin-toggle ${checked ? "is-on" : ""}`}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
    >
      <span>{checked ? <Eye /> : <EyeOff />}</span>
      {label}
    </button>
  );
}

function ImageField({ label, value = "", onChange }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError("");
    try {
      const result = await uploadCmsImage(file);
      onChange(result.url);
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  return (
    <div className="admin-image-field admin-field--wide">
      <span className="admin-field__label">{label}</span>
      <div className="admin-image-field__row">
        <div className="admin-image-field__preview">
          {value ? <img src={value} alt="Vista previa" /> : <ImagePlus />}
        </div>
        <div className="admin-image-field__controls">
          <input value={value} onChange={(event) => onChange(event.target.value)} placeholder="URL de la imagen" />
          <label className="admin-button admin-button--soft admin-button--small">
            {uploading ? <LoaderCircle className="is-spinning" /> : <ImagePlus />}
            {uploading ? "Subiendo…" : "Subir imagen"}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFile} hidden />
          </label>
          {error ? <small className="admin-error">{error}</small> : null}
        </div>
      </div>
    </div>
  );
}

function LoginScreen({ onLogin, configured, error: initialError }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError || "");

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await loginAdmin(email, password);
      onLogin(result.user);
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="admin-login">
      <div className="admin-login__orb admin-login__orb--coral" aria-hidden="true" />
      <div className="admin-login__orb admin-login__orb--water" aria-hidden="true" />
      <section className="admin-login__panel">
        <div className="admin-login__brand">
          <img className="admin-brand-logo" src={ASOLEA_ASSETS.wordmark} alt="Asolea" />
          <strong>Administrador</strong>
        </div>
        <div>
          <span className="admin-kicker">Panel privado</span>
          <h1>Tu tienda,<br />bajo control.</h1>
          <p>Edita cada sección, producto, imagen y texto sin tocar el código.</p>
        </div>

        <form className="admin-login__form" onSubmit={submit}>
          <Field label="Correo administrador">
            <input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </Field>
          <Field label="Contraseña">
            <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          </Field>
          {configured === false ? (
            <div className="admin-alert">El acceso administrador todavía no está configurado en Vercel.</div>
          ) : null}
          {error ? <div className="admin-alert admin-alert--error">{error}</div> : null}
          <button className="admin-button admin-button--primary" type="submit" disabled={busy || configured === false}>
            {busy ? <LoaderCircle className="is-spinning" /> : <ArrowLeft />}
            {busy ? "Ingresando…" : "Entrar al panel"}
          </button>
        </form>

        <a className="admin-login__back" href="/">
          <ArrowLeft /> Volver a la tienda
        </a>
      </section>
    </main>
  );
}

function BrandingEditor({ content, updateBranding }) {
  const branding = content.branding;
  return (
    <EditorCard eyebrow="Configuración general" title="Identidad y contacto" description="Estos datos se usan en la navegación, el pie de página y los enlaces de contacto.">
      <div className="admin-form-grid">
        <ImageField label="Logo principal" value={branding.wordmark || ASOLEA_ASSETS.wordmark} onChange={(wordmark) => updateBranding({ wordmark })} wide />
        <TextField label="Nombre de la marca" value={branding.name} onChange={(name) => updateBranding({ name })} />
        <TextField label="Subtítulo" value={branding.subtitle} onChange={(subtitle) => updateBranding({ subtitle })} />
        <TextField label="WhatsApp" value={branding.whatsappNumber} onChange={(whatsappNumber) => updateBranding({ whatsappNumber })} hint="Incluye el indicativo del país, solo números." />
        <TextField label="Correo de pedidos" type="email" value={branding.email} onChange={(email) => updateBranding({ email })} />
        <TextField label="URL de Instagram" value={branding.instagramUrl} onChange={(instagramUrl) => updateBranding({ instagramUrl })} wide />
        <TextField label="Texto del pie de página" value={branding.footerText} onChange={(footerText) => updateBranding({ footerText })} multiline wide />
      </div>
    </EditorCard>
  );
}

function PaymentEditor({ payment, updatePayment }) {
  return (
    <EditorCard eyebrow="Configuración de compra" title="Pago y transferencia" description="Estos datos aparecen después de que el cliente completa su información de envío.">
      <div className="admin-form-grid">
        <ImageField label="Código QR" value={payment.qrImage || ASOLEA_ASSETS.paymentQr} onChange={(qrImage) => updatePayment({ qrImage })} wide />
        <TextField label="Título" value={payment.title} onChange={(title) => updatePayment({ title })} />
        <TextField label="Banco" value={payment.bankName} onChange={(bankName) => updatePayment({ bankName })} />
        <TextField label="Número de cuenta" value={payment.accountNumber} onChange={(accountNumber) => updatePayment({ accountNumber })} />
        <TextField label="Tipo de cuenta" value={payment.accountType} onChange={(accountType) => updatePayment({ accountType })} />
        <TextField label="Llave Bre-B" value={payment.brebKey} onChange={(brebKey) => updatePayment({ brebKey })} />
        <TextField label="Costo fijo de envío" type="number" value={payment.shippingFee ?? 0} onChange={(shippingFee) => updatePayment({ shippingFee: Math.max(0, Number(shippingFee) || 0) })} hint="Usa 0 si todavía no deseas cobrar envío desde la web." />
        <TextField label="Instrucciones" value={payment.instructions} onChange={(instructions) => updatePayment({ instructions })} multiline rows={5} wide />
      </div>
    </EditorCard>
  );
}

function WelcomeEditor({ welcome, updateWelcome }) {
  return (
    <EditorCard eyebrow="Primera impresión" title="Pantalla de bienvenida" description="Controla la experiencia animada que aparece antes de entrar a la tienda.">
      <div className="admin-editor__toolbar">
        <Toggle checked={welcome.enabled} onChange={(enabled) => updateWelcome({ enabled })} label={welcome.enabled ? "Visible" : "Oculta"} />
      </div>
      <div className="admin-form-grid">
        <TextField label="Texto superior" value={welcome.eyebrow} onChange={(eyebrow) => updateWelcome({ eyebrow })} />
        <TextField label="Texto manuscrito" value={welcome.script} onChange={(script) => updateWelcome({ script })} />
        <TextField label="Título" value={welcome.title} onChange={(title) => updateWelcome({ title })} multiline rows={3} hint="Usa Enter para dividir el título en líneas." />
        <TextField label="Descripción" value={welcome.description} onChange={(description) => updateWelcome({ description })} multiline rows={4} />
        <TextField label="Texto del botón" value={welcome.buttonLabel} onChange={(buttonLabel) => updateWelcome({ buttonLabel })} />
        <ImageField label="Imagen principal" value={welcome.mainImage} onChange={(mainImage) => updateWelcome({ mainImage })} />
        <ImageField label="Imagen secundaria" value={welcome.accentImage} onChange={(accentImage) => updateWelcome({ accentImage })} />
      </div>
    </EditorCard>
  );
}

function EditorCard({ eyebrow, title, description, children }) {
  return (
    <section className="admin-editor-card">
      <header className="admin-editor-card__head">
        <div>
          <span className="admin-kicker">{eyebrow}</span>
          <h2>{title}</h2>
        </div>
        {description ? <p>{description}</p> : null}
      </header>
      {children}
    </section>
  );
}

function ItemActions({ onUp, onDown, onDelete, disableUp, disableDown }) {
  return (
    <div className="admin-item-actions">
      <button type="button" onClick={onUp} disabled={disableUp} aria-label="Subir"><ArrowUp /></button>
      <button type="button" onClick={onDown} disabled={disableDown} aria-label="Bajar"><ArrowDown /></button>
      <button className="is-danger" type="button" onClick={onDelete} aria-label="Eliminar"><Trash2 /></button>
    </div>
  );
}

function SectionEditor({ section, products, onChange, onDelete }) {
  if (!section) return null;

  const patch = (next) => onChange({ ...section, ...next });
  const updateListItem = (key, index, nextItem) => {
    const next = [...(section[key] || [])];
    next[index] = nextItem;
    patch({ [key]: next });
  };
  const moveListItem = (key, index, direction) => {
    const next = [...(section[key] || [])];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    patch({ [key]: next });
  };
  const deleteListItem = (key, index) => patch({ [key]: (section[key] || []).filter((_, itemIndex) => itemIndex !== index) });

  return (
    <EditorCard eyebrow="Editor de sección" title={section.title || "Sin título"} description={`Tipo: ${SECTION_TYPES.find((item) => item.value === section.type)?.label || section.type}`}>
      <div className="admin-editor__toolbar">
        <Toggle checked={section.enabled !== false} onChange={(enabled) => patch({ enabled })} label={section.enabled !== false ? "Visible" : "Oculta"} />
        <button className="admin-button admin-button--danger admin-button--small" type="button" onClick={onDelete}><Trash2 /> Eliminar sección</button>
      </div>

      <div className="admin-form-grid">
        <TextField label="Identificador" value={section.id} onChange={(id) => patch({ id: id.replace(/[^a-zA-Z0-9-_]/g, "-") })} hint="También se usa en los enlaces internos." />
        <TextField label="Nombre en el menú" value={section.navLabel || ""} onChange={(navLabel) => patch({ navLabel })} />
        <TextField label="Texto superior" value={section.eyebrow || ""} onChange={(eyebrow) => patch({ eyebrow })} />
        <TextField label="Título" value={section.title || ""} onChange={(title) => patch({ title })} multiline rows={3} />
        {section.type !== "about" && section.type !== "instagram" ? (
          <TextField label="Descripción" value={section.description || ""} onChange={(description) => patch({ description })} multiline rows={4} wide />
        ) : null}

        {section.type === "hero" ? (
          <>
            <ImageField label="Imagen de portada" value={section.image || ""} onChange={(image) => patch({ image })} />
            <TextField label="Botón principal" value={section.primaryLabel || ""} onChange={(primaryLabel) => patch({ primaryLabel })} />
            <TextField label="Destino principal" value={section.primaryTarget || ""} onChange={(primaryTarget) => patch({ primaryTarget })} />
            <TextField label="Botón secundario" value={section.secondaryLabel || ""} onChange={(secondaryLabel) => patch({ secondaryLabel })} />
            <TextField label="Destino secundario" value={section.secondaryTarget || ""} onChange={(secondaryTarget) => patch({ secondaryTarget })} />
            <TextField label="Notas inferiores" value={(section.notes || []).join("\n")} onChange={(value) => patch({ notes: value.split("\n").map((item) => item.trim()).filter(Boolean) })} multiline rows={4} hint="Una característica por línea." wide />
          </>
        ) : null}

        {section.type === "about" || section.type === "custom" || section.type === "sizeGuide" ? (
          <ImageField label="Imagen de la sección" value={section.image || ""} onChange={(image) => patch({ image })} />
        ) : null}

        {section.type === "products" ? (
          <Field label="Color de fondo"><select value={section.tone || "ivory"} onChange={(event) => patch({ tone: event.target.value })}><option value="ivory">Marfil</option><option value="sand">Arena</option></select></Field>
        ) : null}

        {section.type === "sizeGuide" ? (
          <>
            <TextField label="Texto del botón de ayuda" value={section.buttonLabel || ""} onChange={(buttonLabel) => patch({ buttonLabel })} />
            <TextField label="Texto para ampliar la guía" value={section.openLabel || ""} onChange={(openLabel) => patch({ openLabel })} />
          </>
        ) : null}

        {section.type === "collection" ? (
          <TextField label="Instrucción del carrusel" value={section.interactionHint || ""} onChange={(interactionHint) => patch({ interactionHint })} wide />
        ) : null}

        {section.type === "about" ? (
          <>
            <TextField
              label="Párrafos"
              value={(section.paragraphs || []).join("\n\n")}
              onChange={(value) => patch({ paragraphs: value.split(/\n\s*\n/).filter(Boolean) })}
              multiline
              rows={12}
              hint="Separa cada párrafo dejando una línea vacía."
              wide
            />
            <Field label="Posición de la imagen"><select value={section.imageSide || "right"} onChange={(event) => patch({ imageSide: event.target.value })}><option value="right">Derecha</option><option value="left">Izquierda</option></select></Field>
          </>
        ) : null}

        {section.type === "custom" ? (
          <>
            <TextField label="Contenido" value={section.body || ""} onChange={(body) => patch({ body })} multiline rows={6} wide />
            <TextField label="Texto del botón" value={section.buttonLabel || ""} onChange={(buttonLabel) => patch({ buttonLabel })} />
            <TextField label="Destino del botón" value={section.buttonTarget || ""} onChange={(buttonTarget) => patch({ buttonTarget })} />
            <Field label="Color de fondo">
              <select value={section.tone || "coral"} onChange={(event) => patch({ tone: event.target.value })}>
                <option value="coral">Coral</option><option value="ocean">Océano</option><option value="sand">Arena</option>
              </select>
            </Field>
          </>
        ) : null}
      </div>

      {section.type === "products" || section.type === "collection" ? (
        <div className="admin-subeditor">
          <div className="admin-subeditor__head"><div><span className="admin-kicker">Productos</span><h3>Selecciona qué piezas aparecen</h3></div></div>
          <div className="admin-check-grid">
            {products.map((product) => {
              const selected = (section.productIds || []).includes(product.id);
              return (
                <label className={`admin-product-check ${selected ? "is-selected" : ""}`} key={product.id}>
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => patch({ productIds: selected ? section.productIds.filter((id) => id !== product.id) : [...(section.productIds || []), product.id] })}
                  />
                  <img src={product.images?.[0]} alt="" />
                  <span><strong>{product.name}</strong><small>{product.category}</small></span>
                  {selected ? <Check /> : null}
                </label>
              );
            })}
          </div>
        </div>
      ) : null}

      {section.type === "categories" ? (
        <div className="admin-subeditor">
          <div className="admin-subeditor__head"><div><span className="admin-kicker">Tarjetas</span><h3>Categorías</h3></div><button className="admin-button admin-button--soft admin-button--small" type="button" onClick={() => patch({ items: [...(section.items || []), { filter: "Todos", eyebrow: "Categoría", title: "Nueva categoría", image: "" }] })}><Plus /> Añadir</button></div>
          <div className="admin-repeat-list">
            {(section.items || []).map((item, index) => (
              <article className="admin-repeat-item" key={`${item.title}-${index}`}>
                <ItemActions onUp={() => moveListItem("items", index, -1)} onDown={() => moveListItem("items", index, 1)} onDelete={() => deleteListItem("items", index)} disableUp={index === 0} disableDown={index === section.items.length - 1} />
                <div className="admin-form-grid">
                  <TextField label="Etiqueta" value={item.eyebrow || ""} onChange={(eyebrow) => updateListItem("items", index, { ...item, eyebrow })} />
                  <TextField label="Título" value={item.title || ""} onChange={(title) => updateListItem("items", index, { ...item, title })} />
                  <Field label="Filtro"><select value={item.filter || "Todos"} onChange={(event) => updateListItem("items", index, { ...item, filter: event.target.value })}>{["Todos", ...new Set(products.map((product) => product.category).filter(Boolean))].map((category) => <option value={category} key={category}>{category}</option>)}</select></Field>
                  <ImageField label="Imagen" value={item.image || ""} onChange={(image) => updateListItem("items", index, { ...item, image })} />
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : null}

      {section.type === "faq" ? (
        <div className="admin-subeditor">
          <div className="admin-subeditor__head"><div><span className="admin-kicker">Contenido</span><h3>Preguntas y respuestas</h3></div><button className="admin-button admin-button--soft admin-button--small" type="button" onClick={() => patch({ items: [...(section.items || []), { id: createCmsId("faq"), question: "Nueva pregunta", answer: "Escribe aquí la respuesta." }] })}><Plus /> Añadir</button></div>
          <div className="admin-repeat-list">
            {(section.items || []).map((item, index) => (
              <article className="admin-repeat-item" key={item.id || index}>
                <ItemActions onUp={() => moveListItem("items", index, -1)} onDown={() => moveListItem("items", index, 1)} onDelete={() => deleteListItem("items", index)} disableUp={index === 0} disableDown={index === section.items.length - 1} />
                <div className="admin-form-grid"><TextField label="Pregunta" value={item.question || ""} onChange={(question) => updateListItem("items", index, { ...item, question })} wide /><TextField label="Respuesta" value={item.answer || ""} onChange={(answer) => updateListItem("items", index, { ...item, answer })} multiline rows={4} wide /></div>
              </article>
            ))}
          </div>
        </div>
      ) : null}

      {section.type === "instagram" ? (
        <div className="admin-subeditor">
          <div className="admin-form-grid"><TextField label="Texto del botón de Instagram" value={section.buttonLabel || ""} onChange={(buttonLabel) => patch({ buttonLabel })} wide /></div>
          <div className="admin-subeditor__head"><div><span className="admin-kicker">Galería</span><h3>Publicaciones</h3></div><button className="admin-button admin-button--soft admin-button--small" type="button" onClick={() => patch({ posts: [...(section.posts || []), { id: createCmsId("post"), title: "Nueva publicación", caption: "Descripción", image: "" }] })}><Plus /> Añadir</button></div>
          <div className="admin-repeat-list">
            {(section.posts || []).map((item, index) => (
              <article className="admin-repeat-item" key={item.id || index}>
                <ItemActions onUp={() => moveListItem("posts", index, -1)} onDown={() => moveListItem("posts", index, 1)} onDelete={() => deleteListItem("posts", index)} disableUp={index === 0} disableDown={index === section.posts.length - 1} />
                <div className="admin-form-grid"><TextField label="Título" value={item.title || ""} onChange={(title) => updateListItem("posts", index, { ...item, title })} /><TextField label="Descripción" value={item.caption || ""} onChange={(caption) => updateListItem("posts", index, { ...item, caption })} /><ImageField label="Imagen" value={item.image || ""} onChange={(image) => updateListItem("posts", index, { ...item, image })} /></div>
              </article>
            ))}
          </div>
        </div>
      ) : null}
    </EditorCard>
  );
}

function ProductEditor({ products, selectedId, onSelect, onChange, onDelete, onCreate }) {
  const product = products.find((item) => item.id === selectedId) || products[0];
  if (!product) {
    return <EditorCard eyebrow="Catálogo" title="No hay productos"><button className="admin-button admin-button--primary" type="button" onClick={onCreate}><Plus /> Crear producto</button></EditorCard>;
  }
  const patch = (next) => onChange({ ...product, ...next });
  const stock = Math.max(0, Number(product.stock) || 0);
  const updateStock = (nextValue) => {
    const nextStock = Math.max(0, Number(nextValue) || 0);
    const status = product.status === "soon" ? "soon" : nextStock === 0 ? "soldout" : "available";
    const availability = status === "soon" ? "Próximamente" : nextStock === 0 ? "Agotado" : nextStock <= 3 ? "Últimas unidades" : "En stock";
    patch({ stock: nextStock, status, availability });
  };

  return (
    <div className="admin-products-layout">
      <aside className="admin-product-list">
        <button className="admin-button admin-button--primary admin-button--small" type="button" onClick={onCreate}><Plus /> Nuevo producto</button>
        {products.map((item) => <button className={item.id === product.id ? "is-active" : ""} type="button" key={item.id} onClick={() => onSelect(item.id)}><img src={item.images?.[0]} alt="" /><span><strong>{item.name}</strong><small>{item.category}</small></span><ChevronRight /></button>)}
      </aside>
      <EditorCard eyebrow="Catálogo" title={product.name} description="La información se actualiza en tarjetas, filtros, detalle y carrito.">
        <div className="admin-editor__toolbar"><Toggle checked={Boolean(product.featured)} onChange={(featured) => patch({ featured })} label={product.featured ? "Destacado" : "Sin destacar"} /><span className={`admin-stock-pill ${product.status === "soon" ? "is-soon" : stock === 0 ? "is-soldout" : "is-available"}`}>{product.status === "soon" ? "Próximamente" : stock === 0 ? "Agotado · Por encargo" : `${stock} unidades`}</span><button className="admin-button admin-button--danger admin-button--small" type="button" onClick={() => onDelete(product.id)}><Trash2 /> Eliminar producto</button></div>
        <div className="admin-form-grid">
          <TextField label="Nombre" value={product.name} onChange={(name) => patch({ name })} />
          <TextField label="Identificador" value={product.id} onChange={(id) => patch({ id: id.replace(/[^a-zA-Z0-9-_]/g, "-") })} />
          <TextField label="Categoría" value={product.category} onChange={(category) => patch({ category })} />
          <TextField label="Precio COP" type="number" value={product.price ?? ""} onChange={(price) => patch({ price: price === "" ? null : Number(price) })} />
          <Field label="Estado de publicación"><select value={product.status === "soon" ? "soon" : "sale"} onChange={(event) => event.target.value === "soon" ? patch({ status: "soon", availability: "Próximamente" }) : updateStock(stock)}><option value="sale">En venta</option><option value="soon">Próximamente</option></select></Field>
          <TextField label="Unidades en stock" type="number" value={stock} onChange={updateStock} hint="Al llegar a 0 se mostrará Agotado y solo podrá encargarse por WhatsApp." />
          <TextField label="Descripción" value={product.description} onChange={(description) => patch({ description })} multiline rows={5} wide />
          <TextField label="Colores" value={(product.colors || []).join(", ")} onChange={(value) => patch({ colors: value.split(",").map((item) => item.trim()).filter(Boolean) })} hint="Separados por comas." />
          <TextField label="Tallas" value={(product.sizes || []).join(", ")} onChange={(value) => patch({ sizes: value.split(",").map((item) => item.trim()).filter(Boolean) })} hint="Separadas por comas." />
          <ImageField label="Imagen principal" value={product.images?.[0] || ""} onChange={(image) => patch({ images: [image, ...(product.images || []).slice(1)].filter(Boolean) })} />
          <TextField label="Imágenes adicionales" value={(product.images || []).slice(1).join("\n")} onChange={(value) => patch({ images: [product.images?.[0], ...value.split("\n").map((item) => item.trim())].filter(Boolean) })} multiline rows={5} hint="Una URL por línea para la galería del producto." wide />
        </div>
      </EditorCard>
    </div>
  );
}

const ORDER_STATUS_OPTIONS = [
  { value: "pending_verification", label: "Por verificar" },
  { value: "paid", label: "Pago confirmado" },
  { value: "shipped", label: "Enviado" },
  { value: "cancelled", label: "Cancelado" },
];

function OrderCard({ order, onUpdate, updating }) {
  const [notes, setNotes] = useState(order.adminNotes || "");
  const statusLabel = ORDER_STATUS_OPTIONS.find((item) => item.value === order.status)?.label || order.status;

  return (
    <article className="admin-order-card">
      <header><div><span className="admin-kicker">{order.id}</span><h3>{order.customer.name}</h3><p>{new Date(order.createdAt).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" })}</p></div><span className={`admin-order-status is-${order.status}`}>{statusLabel}</span></header>
      <div className="admin-order-card__grid">
        <div><strong>Contacto y envío</strong><p>{order.customer.phone}<br />{order.customer.email}<br />{order.customer.city}<br />{order.customer.address}</p>{order.customer.notes ? <small>Observaciones: {order.customer.notes}</small> : null}</div>
        <div><strong>Productos</strong>{order.items.map((item, index) => <p key={`${item.productId}-${index}`}>{item.qty} × {item.name}<small>{item.size ? `Talla ${item.size}` : ""}{item.color ? ` · ${item.color}` : ""}</small></p>)}</div>
        <div className="admin-order-card__total"><span>Total</span><strong>{formatMoney(order.total)}</strong><small>Subtotal {formatMoney(order.subtotal)}{order.shippingFee > 0 ? ` + envío ${formatMoney(order.shippingFee)}` : ""}</small></div>
      </div>
      <div className="admin-order-card__actions">
        <label><span>Estado</span><select value={order.status} onChange={(event) => onUpdate(order.id, event.target.value, notes)} disabled={updating}>{ORDER_STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
        <label className="is-wide"><span>Notas internas</span><textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Ej. comprobante recibido, guía de envío…" /></label>
        <button className="admin-button admin-button--soft admin-button--small" type="button" onClick={() => onUpdate(order.id, order.status, notes)} disabled={updating}>{updating ? <LoaderCircle className="is-spinning" /> : <Save />} Guardar nota</button>
      </div>
    </article>
  );
}

function OrdersEditor({ orders, loading, updatingId, onRefresh, onUpdate }) {
  const [filter, setFilter] = useState("pending_verification");
  const visibleOrders = orders.filter((order) => order.status === filter);

  return (
    <EditorCard eyebrow="Ventas" title="Pedidos y comprobantes" description="Un pedido solo cuenta como venta completada cuando revisas el comprobante de WhatsApp y lo marcas como Pago confirmado.">
      <div className="admin-orders-toolbar">
        <div>{ORDER_STATUS_OPTIONS.map((option) => <button className={filter === option.value ? "is-active" : ""} type="button" key={option.value} onClick={() => setFilter(option.value)}>{option.label}<em>{orders.filter((order) => order.status === option.value).length}</em></button>)}</div>
        <button className="admin-button admin-button--soft admin-button--small" type="button" onClick={onRefresh} disabled={loading}><RefreshCcw className={loading ? "is-spinning" : ""} /> Actualizar</button>
      </div>
      <div className="admin-orders-list">
        {loading ? <div className="admin-orders-empty"><LoaderCircle className="is-spinning" /> Cargando pedidos…</div> : null}
        {!loading && !visibleOrders.length ? <div className="admin-orders-empty">No hay pedidos en este estado.</div> : null}
        {!loading ? visibleOrders.map((order) => <OrderCard key={order.id} order={order} onUpdate={onUpdate} updating={updatingId === order.id} />) : null}
      </div>
    </EditorCard>
  );
}

function validateContentForPublish(content) {
  const sections = Array.isArray(content.sections) ? content.sections : [];
  const products = Array.isArray(content.products) ? content.products : [];
  const sectionIds = sections.map((section) => String(section.id || "").trim());
  const productIds = products.map((product) => String(product.id || "").trim());
  const duplicateSection = sectionIds.find((id, index) => id && sectionIds.indexOf(id) !== index);
  const duplicateProduct = productIds.find((id, index) => id && productIds.indexOf(id) !== index);

  if (sectionIds.some((id) => !id)) return "Todas las secciones necesitan un identificador.";
  if (duplicateSection) return `El identificador de sección “${duplicateSection}” está repetido.`;
  if (productIds.some((id) => !id)) return "Todos los productos necesitan un identificador.";
  if (duplicateProduct) return `El identificador de producto “${duplicateProduct}” está repetido.`;

  for (const product of products) {
    if (!String(product.name || "").trim()) return "Todos los productos necesitan un nombre.";
    if (!String(product.category || "").trim()) return `${product.name} necesita una categoría.`;
    if (!product.images?.[0]) return `${product.name} necesita una imagen principal.`;
    if (product.status !== "soon" && (!Number.isFinite(Number(product.price)) || Number(product.price) < 0)) return `${product.name} necesita un precio válido.`;
    if (!Number.isFinite(Number(product.stock)) || Number(product.stock) < 0) return `${product.name} tiene un inventario inválido.`;
  }

  const productIdSet = new Set(productIds);
  const categorySet = new Set(["Todos", ...products.map((product) => product.category).filter(Boolean)]);
  for (const section of sections) {
    const missingProduct = (section.productIds || []).find((id) => !productIdSet.has(id));
    if (missingProduct) return `La sección “${section.title || section.id}” contiene un producto que ya no existe.`;
    if (section.type === "categories") {
      const invalidFilter = (section.items || []).find((item) => !categorySet.has(item.filter));
      if (invalidFilter) return `La categoría “${invalidFilter.title || "Sin título"}” usa un filtro que no existe en los productos.`;
    }
  }

  if (!content.branding?.wordmark) return "Agrega el logo principal de Asolea.";
  if (!content.branding?.whatsappNumber) return "Configura el número de WhatsApp de la tienda.";
  if (!content.payment?.qrImage && !content.payment?.accountNumber && !content.payment?.brebKey) return "Configura al menos un método de pago: QR, cuenta o llave Bre-B.";
  return "";
}

function AdminDashboard({ user, initialContent, onLogout }) {
  const [content, setContent] = useState(initialContent);
  const [active, setActive] = useState("overview");
  const [selectedProductId, setSelectedProductId] = useState(initialContent.products[0]?.id || null);
  const [newSectionType, setNewSectionType] = useState("custom");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  const selectedSection = useMemo(() => content.sections.find((section) => section.id === active), [content.sections, active]);

  useEffect(() => {
    if (active === "orders" || active === "overview") refreshOrders();
  }, [active]);

  async function refreshOrders() {
    setOrdersLoading(true);
    try {
      const result = await loadOrders();
      setOrders(result.orders || []);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setOrdersLoading(false);
    }
  }

  async function changeOrderStatus(id, status, adminNotes) {
    const currentOrder = orders.find((order) => order.id === id);
    if (status === "paid" && currentOrder?.status !== "paid" && !window.confirm("Marca Pago confirmado únicamente después de revisar el comprobante y verificar el ingreso en Bancolombia. ¿Continuar?")) return;
    setUpdatingOrderId(id);
    try {
      const result = await updateOrder(id, status, adminNotes);
      setOrders((current) => current.map((order) => order.id === id ? result.order : order));
      setNotice("Pedido actualizado correctamente.");
    } catch (error) {
      setNotice(error.message);
    } finally {
      setUpdatingOrderId(null);
    }
  }

  function commit(update) {
    setContent((current) => (typeof update === "function" ? update(current) : update));
    setDirty(true);
    setNotice("");
  }

  function updateSection(nextSection) {
    const previousId = selectedSection.id;
    commit((current) => ({ ...current, sections: current.sections.map((section) => section.id === previousId ? nextSection : section) }));
    if (nextSection.id !== previousId) setActive(nextSection.id);
  }

  function moveSection(index, direction) {
    commit((current) => {
      const sections = [...current.sections];
      const target = index + direction;
      if (target < 0 || target >= sections.length) return current;
      [sections[index], sections[target]] = [sections[target], sections[index]];
      return { ...current, sections };
    });
  }

  function deleteSection(sectionId) {
    if (!window.confirm("¿Eliminar esta sección? El cambio se aplicará al guardar.")) return;
    commit((current) => ({ ...current, sections: current.sections.filter((section) => section.id !== sectionId) }));
    setActive("overview");
  }

  function addSection() {
    const section = createSection(newSectionType);
    commit((current) => ({ ...current, sections: [...current.sections, section] }));
    setActive(section.id);
  }

  async function save() {
    const validationError = validateContentForPublish(content);
    if (validationError) {
      setNotice(validationError);
      return;
    }
    setSaving(true);
    setNotice("");
    try {
      const nextContent = { ...content, updatedAt: new Date().toISOString() };
      await saveCmsContent(nextContent);
      setContent(nextContent);
      setDirty(false);
      setNotice("Cambios publicados correctamente.");
    } catch (error) {
      setNotice(error.message);
    } finally {
      setSaving(false);
    }
  }

  function resetDefaults() {
    if (!window.confirm("¿Restaurar el contenido original? Podrás revisar antes de guardar.")) return;
    commit(cloneCmsContent(DEFAULT_CMS_CONTENT));
    setActive("overview");
  }

  function closeMobileNav() {
    setSidebarOpen(false);
  }

  const visibleCount = content.sections.filter((section) => section.enabled !== false).length;

  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar ${sidebarOpen ? "is-open" : ""}`}>
        <div className="admin-sidebar__brand"><img className="admin-brand-logo admin-brand-logo--sidebar" src={content.branding.wordmark || ASOLEA_ASSETS.wordmark} alt={content.branding.name || "Asolea"} /><strong>Administrador</strong></div>
        <button className="admin-sidebar__close" type="button" onClick={() => setSidebarOpen(false)} aria-label="Cerrar menú"><X /></button>
        <nav>
          <span className="admin-sidebar__label">General</span>
          <button className={active === "overview" ? "is-active" : ""} type="button" onClick={() => { setActive("overview"); closeMobileNav(); }}><LayoutDashboard /> Resumen</button>
          <button className={active === "branding" ? "is-active" : ""} type="button" onClick={() => { setActive("branding"); closeMobileNav(); }}><Settings /> Marca y contacto</button>
          <button className={active === "payment" ? "is-active" : ""} type="button" onClick={() => { setActive("payment"); closeMobileNav(); }}><CreditCard /> Pagos</button>
          <button className={active === "orders" ? "is-active" : ""} type="button" onClick={() => { setActive("orders"); closeMobileNav(); }}><ClipboardList /> Pedidos <em>{orders.filter((order) => order.status === "pending_verification").length}</em></button>
          <button className={active === "welcome" ? "is-active" : ""} type="button" onClick={() => { setActive("welcome"); closeMobileNav(); }}><Sparkles /> Bienvenida</button>
          <button className={active === "products" ? "is-active" : ""} type="button" onClick={() => { setActive("products"); closeMobileNav(); }}><Package /> Productos <em>{content.products.length}</em></button>
          <span className="admin-sidebar__label">Secciones</span>
          {content.sections.map((section, index) => (
            <div className="admin-sidebar__section" key={section.id}>
              <button className={active === section.id ? "is-active" : ""} type="button" onClick={() => { setActive(section.id); closeMobileNav(); }}>
                {section.enabled === false ? <EyeOff /> : <Eye />}
                <span>{section.navLabel || section.title || "Sin título"}<small>{SECTION_TYPES.find((item) => item.value === section.type)?.label}</small></span>
              </button>
              <div><button type="button" onClick={() => moveSection(index, -1)} disabled={index === 0} aria-label="Subir sección"><ArrowUp /></button><button type="button" onClick={() => moveSection(index, 1)} disabled={index === content.sections.length - 1} aria-label="Bajar sección"><ArrowDown /></button></div>
            </div>
          ))}
        </nav>
        <div className="admin-sidebar__create">
          <select value={newSectionType} onChange={(event) => setNewSectionType(event.target.value)}>{SECTION_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}</select>
          <button className="admin-button admin-button--soft admin-button--small" type="button" onClick={addSection}><CirclePlus /> Nueva sección</button>
        </div>
        <div className="admin-sidebar__user"><div>{user?.email?.slice(0, 1).toUpperCase() || "A"}</div><span><strong>Administradora</strong><small>{user?.email}</small></span><button type="button" onClick={onLogout} aria-label="Cerrar sesión"><LogOut /></button></div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <button className="admin-topbar__menu" type="button" onClick={() => setSidebarOpen(true)}><LayoutDashboard /></button>
          <div><span className="admin-kicker">Asolea CMS</span><strong>{dirty ? "Tienes cambios sin guardar" : "Todo está actualizado"}</strong></div>
          <div className="admin-topbar__actions">
            <a className="admin-button admin-button--soft admin-button--small" href="/" target="_blank" rel="noreferrer"><Eye /> Ver tienda</a>
            <button className="admin-button admin-button--primary admin-button--small" type="button" onClick={save} disabled={saving || !dirty}>{saving ? <LoaderCircle className="is-spinning" /> : <Save />}{saving ? "Guardando…" : "Guardar y publicar"}</button>
          </div>
        </header>

        <div className="admin-workspace">
          {notice ? <div className={`admin-notice ${notice.includes("correctamente") ? "is-success" : "is-error"}`}>{notice}<button type="button" onClick={() => setNotice("")}><X /></button></div> : null}

          {active === "overview" ? (
            <div className="admin-overview">
              <header><span className="admin-kicker">Hola</span><h1>El corazón de<br />tu tienda.</h1><p>Desde aquí puedes cambiar cada bloque de la página, ordenar su recorrido y mantener el catálogo al día.</p></header>
              <div className="admin-stats"><article><span>Secciones visibles</span><strong>{visibleCount}</strong><small>de {content.sections.length} creadas</small></article><article><span>Productos con stock</span><strong>{content.products.filter((product) => product.status === "available" && Number(product.stock) > 0).length}</strong><small>{content.products.filter((product) => Number(product.stock) <= 0 && product.status !== "soon").length} agotados</small></article><article><span>Ventas confirmadas</span><strong>{orders.filter((order) => order.status === "paid" || order.status === "shipped").length}</strong><small>Verificadas manualmente</small></article></div>
              <section className="admin-overview__sections"><div><span className="admin-kicker">Estructura</span><h2>Recorrido de la página</h2></div><div className="admin-overview__flow">{content.sections.map((section, index) => <button type="button" key={section.id} onClick={() => setActive(section.id)}><em>{String(index + 1).padStart(2, "0")}</em><span><strong>{section.navLabel || section.title}</strong><small>{section.enabled === false ? "Oculta" : "Visible"}</small></span><ChevronRight /></button>)}</div></section>
              <div className="admin-overview__footer"><button className="admin-button admin-button--soft" type="button" onClick={resetDefaults}><RefreshCcw /> Restaurar contenido original</button><p>La restauración solo se hace pública cuando presionas “Guardar y publicar”.</p></div>
            </div>
          ) : null}

          {active === "branding" ? <BrandingEditor content={content} updateBranding={(next) => commit((current) => ({ ...current, branding: { ...current.branding, ...next } }))} /> : null}
          {active === "payment" ? <PaymentEditor payment={content.payment} updatePayment={(next) => commit((current) => ({ ...current, payment: { ...current.payment, ...next } }))} /> : null}
          {active === "orders" ? <OrdersEditor orders={orders} loading={ordersLoading} updatingId={updatingOrderId} onRefresh={refreshOrders} onUpdate={changeOrderStatus} /> : null}
          {active === "welcome" ? <WelcomeEditor welcome={content.welcome} updateWelcome={(next) => commit((current) => ({ ...current, welcome: { ...current.welcome, ...next } }))} /> : null}
          {active === "products" ? (
            <ProductEditor
              products={content.products}
              selectedId={selectedProductId}
              onSelect={setSelectedProductId}
              onChange={(nextProduct) => {
                const previousId = selectedProductId;
                commit((current) => ({ ...current, products: current.products.map((product) => product.id === previousId ? nextProduct : product), sections: current.sections.map((section) => ({ ...section, productIds: section.productIds?.map((id) => id === previousId ? nextProduct.id : id) })) }));
                if (nextProduct.id !== previousId) setSelectedProductId(nextProduct.id);
              }}
              onCreate={() => {
                const id = createCmsId("producto");
                const product = { id, name: "Nuevo producto", category: "Bikinis", price: 0, availability: "En stock", status: "available", stock: 10, description: "Describe esta nueva pieza.", colors: ["Coral"], sizes: ["S", "M", "L"], images: [content.welcome.mainImage], featured: false, fresh: true };
                commit((current) => ({ ...current, products: [...current.products, product] }));
                setSelectedProductId(id);
              }}
              onDelete={(productId) => {
                if (!window.confirm("¿Eliminar este producto del catálogo?")) return;
                commit((current) => ({ ...current, products: current.products.filter((product) => product.id !== productId), sections: current.sections.map((section) => ({ ...section, productIds: section.productIds?.filter((id) => id !== productId) })) }));
                setSelectedProductId(content.products.find((product) => product.id !== productId)?.id || null);
              }}
            />
          ) : null}
          {selectedSection ? <SectionEditor section={selectedSection} products={content.products} onChange={updateSection} onDelete={() => deleteSection(selectedSection.id)} /> : null}
        </div>
      </main>
    </div>
  );
}

function AdminApp() {
  const [booting, setBooting] = useState(true);
  const [session, setSession] = useState(null);
  const [configured, setConfigured] = useState(true);
  const [content, setContent] = useState(normalizeCmsContent());
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function boot() {
      try {
        const sessionResult = await loadAdminSession();
        if (!active) return;
        setConfigured(sessionResult.configured !== false);
        if (sessionResult.authenticated) {
          const nextContent = await loadCmsContent();
          if (!active) return;
          setContent(nextContent);
          setSession(sessionResult.user);
        }
      } catch (bootError) {
        if (!active) return;
        setError(bootError.message);
      } finally {
        if (active) setBooting(false);
      }
    }
    boot();
    return () => { active = false; };
  }, []);

  async function handleLogin(user) {
    setBooting(true);
    try {
      const nextContent = await loadCmsContent();
      setContent(nextContent);
      setSession(user);
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setBooting(false);
    }
  }

  async function handleLogout() {
    await logoutAdmin().catch(() => null);
    setSession(null);
  }

  if (booting) {
    return <div className="admin-boot"><LoaderCircle className="is-spinning" /><span>Preparando tu tienda…</span></div>;
  }

  if (!session) {
    return <LoginScreen onLogin={handleLogin} configured={configured} error={error} />;
  }

  return <AdminDashboard user={session} initialContent={content} onLogout={handleLogout} />;
}

export default AdminApp;
