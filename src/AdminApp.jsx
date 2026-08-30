import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  ChevronRight,
  CirclePlus,
  Eye,
  EyeOff,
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
} from "./cmsClient";
import { ASOLEA_ASSETS } from "./data";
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
        {section.type !== "about" ? (
          <TextField label="Descripción" value={section.description || ""} onChange={(description) => patch({ description })} multiline rows={4} wide />
        ) : null}

        {section.type === "hero" ? (
          <>
            <ImageField label="Imagen de portada" value={section.image || ""} onChange={(image) => patch({ image })} />
            <TextField label="Botón principal" value={section.primaryLabel || ""} onChange={(primaryLabel) => patch({ primaryLabel })} />
            <TextField label="Destino principal" value={section.primaryTarget || ""} onChange={(primaryTarget) => patch({ primaryTarget })} />
            <TextField label="Botón secundario" value={section.secondaryLabel || ""} onChange={(secondaryLabel) => patch({ secondaryLabel })} />
            <TextField label="Destino secundario" value={section.secondaryTarget || ""} onChange={(secondaryTarget) => patch({ secondaryTarget })} />
          </>
        ) : null}

        {section.type === "collection" || section.type === "about" || section.type === "custom" ? (
          <ImageField label="Imagen de la sección" value={section.image || ""} onChange={(image) => patch({ image })} />
        ) : null}

        {section.type === "about" ? (
          <TextField
            label="Párrafos"
            value={(section.paragraphs || []).join("\n\n")}
            onChange={(value) => patch({ paragraphs: value.split(/\n\s*\n/).filter(Boolean) })}
            multiline
            rows={12}
            hint="Separa cada párrafo dejando una línea vacía."
            wide
          />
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
          <div className="admin-subeditor__head"><div><span className="admin-kicker">Tarjetas</span><h3>Categorías</h3></div><button className="admin-button admin-button--soft admin-button--small" type="button" onClick={() => patch({ items: [...(section.items || []), { filter: "Todos", eyebrow: "Categoría", title: "Nueva categoría", image: "", wide: false }] })}><Plus /> Añadir</button></div>
          <div className="admin-repeat-list">
            {(section.items || []).map((item, index) => (
              <article className="admin-repeat-item" key={`${item.title}-${index}`}>
                <ItemActions onUp={() => moveListItem("items", index, -1)} onDown={() => moveListItem("items", index, 1)} onDelete={() => deleteListItem("items", index)} disableUp={index === 0} disableDown={index === section.items.length - 1} />
                <div className="admin-form-grid">
                  <TextField label="Etiqueta" value={item.eyebrow || ""} onChange={(eyebrow) => updateListItem("items", index, { ...item, eyebrow })} />
                  <TextField label="Título" value={item.title || ""} onChange={(title) => updateListItem("items", index, { ...item, title })} />
                  <TextField label="Filtro" value={item.filter || ""} onChange={(filter) => updateListItem("items", index, { ...item, filter })} />
                  <Field label="Formato"><select value={item.wide ? "wide" : "normal"} onChange={(event) => updateListItem("items", index, { ...item, wide: event.target.value === "wide" })}><option value="normal">Normal</option><option value="wide">Ancha</option></select></Field>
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

  return (
    <div className="admin-products-layout">
      <aside className="admin-product-list">
        <button className="admin-button admin-button--primary admin-button--small" type="button" onClick={onCreate}><Plus /> Nuevo producto</button>
        {products.map((item) => <button className={item.id === product.id ? "is-active" : ""} type="button" key={item.id} onClick={() => onSelect(item.id)}><img src={item.images?.[0]} alt="" /><span><strong>{item.name}</strong><small>{item.category}</small></span><ChevronRight /></button>)}
      </aside>
      <EditorCard eyebrow="Catálogo" title={product.name} description="La información se actualiza en tarjetas, filtros, detalle y carrito.">
        <div className="admin-editor__toolbar"><Toggle checked={product.status === "available"} onChange={(available) => patch({ status: available ? "available" : "soon", availability: available ? "En stock" : "Próximamente" })} label={product.status === "available" ? "Disponible" : "Próximamente"} /><button className="admin-button admin-button--danger admin-button--small" type="button" onClick={() => onDelete(product.id)}><Trash2 /> Eliminar producto</button></div>
        <div className="admin-form-grid">
          <TextField label="Nombre" value={product.name} onChange={(name) => patch({ name })} />
          <TextField label="Identificador" value={product.id} onChange={(id) => patch({ id: id.replace(/[^a-zA-Z0-9-_]/g, "-") })} />
          <TextField label="Categoría" value={product.category} onChange={(category) => patch({ category })} />
          <TextField label="Precio COP" type="number" value={product.price ?? ""} onChange={(price) => patch({ price: price === "" ? null : Number(price) })} />
          <TextField label="Disponibilidad" value={product.availability} onChange={(availability) => patch({ availability })} />
          <TextField label="Descripción" value={product.description} onChange={(description) => patch({ description })} multiline rows={5} wide />
          <TextField label="Colores" value={(product.colors || []).join(", ")} onChange={(value) => patch({ colors: value.split(",").map((item) => item.trim()).filter(Boolean) })} hint="Separados por comas." />
          <TextField label="Tallas" value={(product.sizes || []).join(", ")} onChange={(value) => patch({ sizes: value.split(",").map((item) => item.trim()).filter(Boolean) })} hint="Separadas por comas." />
          <TextField label="Imágenes" value={(product.images || []).join("\n")} onChange={(value) => patch({ images: value.split("\n").map((item) => item.trim()).filter(Boolean) })} multiline rows={6} hint="Una URL por línea. La primera es la portada." wide />
        </div>
      </EditorCard>
    </div>
  );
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

  const selectedSection = useMemo(() => content.sections.find((section) => section.id === active), [content.sections, active]);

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
              <div className="admin-stats"><article><span>Secciones visibles</span><strong>{visibleCount}</strong><small>de {content.sections.length} creadas</small></article><article><span>Productos</span><strong>{content.products.length}</strong><small>{content.products.filter((product) => product.status === "available").length} disponibles</small></article><article><span>Última publicación</span><strong>{content.updatedAt ? new Date(content.updatedAt).toLocaleDateString("es-CO", { day: "2-digit", month: "short" }) : "—"}</strong><small>{content.updatedAt ? "Contenido guardado" : "Contenido inicial"}</small></article></div>
              <section className="admin-overview__sections"><div><span className="admin-kicker">Estructura</span><h2>Recorrido de la página</h2></div><div className="admin-overview__flow">{content.sections.map((section, index) => <button type="button" key={section.id} onClick={() => setActive(section.id)}><em>{String(index + 1).padStart(2, "0")}</em><span><strong>{section.navLabel || section.title}</strong><small>{section.enabled === false ? "Oculta" : "Visible"}</small></span><ChevronRight /></button>)}</div></section>
              <div className="admin-overview__footer"><button className="admin-button admin-button--soft" type="button" onClick={resetDefaults}><RefreshCcw /> Restaurar contenido original</button><p>La restauración solo se hace pública cuando presionas “Guardar y publicar”.</p></div>
            </div>
          ) : null}

          {active === "branding" ? <BrandingEditor content={content} updateBranding={(next) => commit((current) => ({ ...current, branding: { ...current.branding, ...next } }))} /> : null}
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
                const product = { id, name: "Nuevo producto", category: "Bikinis", price: 0, availability: "En stock", status: "available", description: "Describe esta nueva pieza.", colors: ["Coral"], sizes: ["S", "M", "L"], images: [content.welcome.mainImage], featured: false, fresh: true };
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
