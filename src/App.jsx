import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AnimatedContent, FadeContent } from "@appletosolutions/reactbits";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Menu,
  MessageCircle,
  Minus,
  Plus,
  Send,
  ShoppingBag,
  Camera,
  Trash2,
  X,
  ZoomIn,
} from "lucide-react";
import {
  ASOLEA_ASSETS,
  CONFIG,
  HERO_NOTES,
  formatMoney,
  getColorHex,
} from "./data";
import { normalizeCmsContent } from "./cmsDefaults";
import { createOrder, loadCmsContent } from "./cmsClient";
import CategoryCarousel from "./components/CategoryCarousel";
import CircularGallery from "./components/CircularGallery";
import Ferrofluid from "./components/Ferrofluid";
import RippleDistortion from "./components/RippleDistortion";
import Stepper, { Step } from "./components/Stepper";

const STORAGE_KEY = "asolea-cart-v1";
const FERROFLUID_COLORS = ["#0a586d", "#8fcbd3", "#f06f5f", "#f6b647"];
const THANK_YOU_MESSAGE =
  "Tu pedido quedó pendiente de verificación. Adjunta el comprobante en WhatsApp para que podamos confirmar el pago y el envío.";
const SUPPORT_MESSAGE = "Hola, tengo una duda sobre Asolea.";

const INITIAL_CHECKOUT_FORM = {
  name: "",
  phone: "",
  email: "",
  city: "",
  address: "",
  notes: "",
};

const INITIAL_PRODUCT_MODAL = {
  open: false,
  productId: null,
  imageIndex: 0,
  size: null,
  color: null,
  zoom: 1,
  panX: 0,
  panY: 0,
};

const PRODUCT_IMAGE_ZOOM = 1.85;
const FOCUSABLE_SELECTOR = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function WhatsAppIcon() {
  return (
    <svg className="whatsapp-icon" viewBox="0 0 448 512" role="img" aria-hidden="true">
      <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32 101.5 32 1.9 131.6 1.9 254c0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z" />
    </svg>
  );
}

function loadCart() {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function buildCartKey(item) {
  return [item.productId, item.size || "-", item.color || "-"].join("|");
}

function getVariantLabel(item) {
  const parts = [];

  if (item.size) {
    parts.push(`Talla ${item.size}`);
  }

  if (item.color) {
    parts.push(item.color);
  }

  return parts.length ? parts.join(" · ") : "Sin variante";
}

function buildWhatsAppUrl(message, branding = CONFIG) {
  const contact = String(branding?.whatsappNumber || "").trim();
  const encodedMessage = encodeURIComponent(message);
  const numericContact = contact.replace(/\D/g, "");

  if (/^\+?[\d\s().-]+$/.test(contact) && numericContact.length >= 7) {
    return `https://wa.me/${numericContact}?text=${encodedMessage}`;
  }

  const username = contact
    .replace(/^@/, "")
    .replace(/^https?:\/\/(?:www\.)?(?:wa\.me|api\.whatsapp\.com)\//i, "")
    .split(/[/?#]/, 1)[0]
    .trim();

  if (username && /^[\p{L}\p{N}._-]+$/u.test(username)) {
    return `https://wa.me/${encodeURIComponent(username)}?text=${encodedMessage}`;
  }

  return `https://wa.me/asolea.co?text=${encodedMessage}`;
}

function buildCheckoutMessage(order) {
  const lines = [`Hola, acabo de realizar el pedido ${order.id} en Asolea.`, ""];
  order.items.forEach((item) => lines.push(`• ${item.name}${item.size ? ` · Talla ${item.size}` : ""}${item.color ? ` · ${item.color}` : ""} x${item.qty}`));
  lines.push("", `Total pagado: ${formatMoney(order.total)}`, "", `Nombre: ${order.customer.name}`, `Celular: ${order.customer.phone}`, `Correo: ${order.customer.email}`, `Ciudad: ${order.customer.city}`, `Dirección: ${order.customer.address}`);
  if (order.customer.notes) lines.push(`Observaciones: ${order.customer.notes}`);
  lines.push("", "Adjunto en este chat el comprobante de pago para su verificación. Quedo atenta a la confirmación y fecha de envío.");
  return lines.join("\n");
}

function isSoldOut(product) {
  return product.status === "soldout" || (product.status === "available" && Number(product.stock) <= 0);
}

function availabilityLabel(product) {
  if (product.status === "soon") return "Próximamente";
  if (isSoldOut(product)) return "Agotado · Disponible por encargo";
  return product.availability || "En stock";
}

function AvailabilityIcon({ product }) {
  if (product.status === "soon") return <Clock aria-hidden="true" />;
  if (isSoldOut(product)) return <MessageCircle aria-hidden="true" />;
  return <CheckCircle2 aria-hidden="true" />;
}

function scrollToSection(id) {
  if (typeof document === "undefined") {
    return;
  }

  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function SectionHeader({ eyebrow, title, description, right }) {
  return (
    <div className="section-head section-head--split">
      <div>
        <AnimatedContent direction="vertical" distance={18} duration={0.55} animateOpacity>
          <div>
            <span className="eyebrow">{eyebrow}</span>
            <h2>{title}</h2>
          </div>
        </AnimatedContent>
      </div>
      {right ?? <p>{description}</p>}
    </div>
  );
}

function WelcomeExperience({ onEnter, content, brandName, wordmark }) {
  const reduceMotion = useReducedMotion();
  const [ready, setReady] = useState(Boolean(reduceMotion));

  useEffect(() => {
    if (reduceMotion) {
      setReady(true);
      return undefined;
    }

    const timer = window.setTimeout(() => setReady(true), 2300);
    return () => window.clearTimeout(timer);
  }, [reduceMotion]);

  useEffect(() => {
    if (!ready) {
      return;
    }

    const frame = window.requestAnimationFrame(() => document.getElementById("enter-store")?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [ready]);

  useEffect(() => {
    if (!ready) return undefined;

    function trapFocus(event) {
      if (event.key !== "Tab") return;
      const enterButton = document.getElementById("enter-store");
      if (!enterButton) return;
      event.preventDefault();
      enterButton.focus();
    }

    document.addEventListener("keydown", trapFocus);
    return () => document.removeEventListener("keydown", trapFocus);
  }, [ready]);

  const instant = reduceMotion ? { duration: 0 } : undefined;

  return (
    <motion.section
      className="welcome"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-title"
      tabIndex={0}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, y: "-2%" }}
      transition={{ duration: reduceMotion ? 0 : 0.75, ease: [0.76, 0, 0.24, 1] }}
    >
      <div className="welcome__glow welcome__glow--coral" aria-hidden="true" />
      <div className="welcome__glow welcome__glow--ocean" aria-hidden="true" />

      <div className="welcome__layout">
        <motion.div
          className="welcome__copy"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={instant || { duration: 0.6, delay: 0.2 }}
        >
          <motion.span
            className="welcome__eyebrow"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={instant || { duration: 0.65, delay: 0.45 }}
          >
            {content.eyebrow}
          </motion.span>

          <div className="welcome__title-wrap">
            <motion.h1
              id="welcome-title"
              initial={{ opacity: 0, y: 42 }}
              animate={{ opacity: 1, y: 0 }}
              transition={instant || { duration: 0.85, delay: 0.68, ease: [0.22, 1, 0.36, 1] }}
            >
              {String(content.title || "").split("\n").map((line, index) => (
                <span key={`${line}-${index}`}>{line}{index < String(content.title || "").split("\n").length - 1 ? <br /> : null}</span>
              ))}
            </motion.h1>
          </div>

          <motion.p
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={instant || { duration: 0.7, delay: 1.22 }}
          >
            {content.description}
          </motion.p>

          <AnimatePresence>
            {ready ? (
              <motion.button
                id="enter-store"
                className="welcome__button"
                type="button"
                onClick={onEnter}
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={instant || { duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              >
                {content.buttonLabel}
                <span className="welcome__button-icon" aria-hidden="true">
                  <ArrowRight />
                </span>
              </motion.button>
            ) : null}
          </AnimatePresence>
        </motion.div>

        <div className="welcome__visual" aria-hidden="true">
          <motion.figure
            className="welcome__photo welcome__photo--main"
            initial={{ clipPath: "inset(0 0 100% 0)", scale: 1.08 }}
            animate={{ clipPath: "inset(0 0 0% 0)", scale: 1 }}
            transition={instant || { duration: 1.25, delay: 0.18, ease: [0.76, 0, 0.24, 1] }}
          >
            <img src={content.mainImage} alt="" />
          </motion.figure>

          <motion.figure
            className="welcome__photo welcome__photo--accent"
            initial={{ opacity: 0, y: 60, rotate: 5 }}
            animate={{ opacity: 1, y: 0, rotate: 2 }}
            transition={instant || { duration: 0.9, delay: 1.05, ease: [0.22, 1, 0.36, 1] }}
          >
            <img src={content.accentImage} alt="" />
          </motion.figure>

          <motion.span
            className="welcome__stamp"
            initial={{ opacity: 0, scale: 0.65, rotate: -22 }}
            animate={{ opacity: 1, scale: 1, rotate: -12 }}
            transition={instant || { duration: 0.7, delay: 1.55, ease: "backOut" }}
          >
            <img src={wordmark || ASOLEA_ASSETS.wordmark} alt="" />
          </motion.span>
        </div>
      </div>

      <motion.div
        className="welcome__brand"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={instant || { duration: 0.6, delay: 1.7 }}
        aria-hidden="true"
      >
        {String(brandName || "Asolea").toUpperCase()}
      </motion.div>
    </motion.section>
  );
}

function App() {
  const [content, setContent] = useState(() => normalizeCmsContent());
  const [filter, setFilter] = useState("Todos");
  const [cart, setCart] = useState(loadCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState(1);
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [productModal, setProductModal] = useState(INITIAL_PRODUCT_MODAL);
  const [checkoutForm, setCheckoutForm] = useState(INITIAL_CHECKOUT_FORM);
  const [toast, setToast] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(true);
  const [instagramIndex, setInstagramIndex] = useState(0);
  const [imageDragging, setImageDragging] = useState(false);
  const imageDragRef = useRef(null);
  const suppressImageClickRef = useRef(false);
  const introDismissedRef = useRef(false);

  const productsById = useMemo(() => new Map(content.products.map((product) => [product.id, product])), [content.products]);

  const cartItems = useMemo(
    () =>
      cart
        .map((item) => {
          const product = productsById.get(item.productId);
          if (!product) {
            return null;
          }

          return {
            ...item,
            product,
            variant: getVariantLabel(item),
            lineTotal: typeof product.price === "number" ? product.price * item.qty : 0,
          };
        })
        .filter(Boolean),
    [cart, productsById],
  );

  const subtotal = useMemo(() => cartItems.reduce((total, item) => total + item.lineTotal, 0), [cartItems]);
  const shippingFee = Math.max(0, Number(content.payment?.shippingFee) || 0);
  const orderTotal = subtotal + shippingFee;

  const filteredProducts = useMemo(() => {
    if (filter === "Todos") {
      return content.products;
    }

    return content.products.filter((product) => product.category === filter);
  }, [content.products, filter]);

  const filters = useMemo(
    () => ["Todos", ...new Set(content.products.map((product) => product.category).filter(Boolean))],
    [content.products],
  );

  const selectedProduct = productModal.productId ? productsById.get(productModal.productId) : null;
  const activeCommerceOverlay = cartOpen || checkoutOpen || productModal.open;
  const activeOverlay = introOpen || activeCommerceOverlay;

  useEffect(() => {
    let mounted = true;
    loadCmsContent()
      .then((nextContent) => {
        if (!mounted) return;
        setContent(nextContent);
        if (!introDismissedRef.current) setIntroOpen(nextContent.welcome.enabled !== false);
      })
      .catch(() => null);

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    const targetId = window.location.hash.replace("#", "");
    if (!targetId) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: "auto", block: "start" });
    });

    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") {
      return;
    }

    document.body.classList.toggle("menu-open", activeOverlay);
    return () => {
      document.body.classList.remove("menu-open");
    };
  }, [activeOverlay]);

  useEffect(() => {
    function handleEscape(event) {
      if (event.key !== "Escape") {
        return;
      }

      if (checkoutOpen) {
        setCheckoutOpen(false);
        return;
      }

      if (productModal.open) {
        setProductModal(INITIAL_PRODUCT_MODAL);
        return;
      }

      if (cartOpen) {
        setCartOpen(false);
      }
    }

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [cartOpen, checkoutOpen, productModal.open]);

  useEffect(() => {
    if (!activeCommerceOverlay) {
      return undefined;
    }

    const previouslyFocused = document.activeElement;
    const getContainer = () => {
      if (checkoutOpen) return document.querySelector(".modal--checkout");
      if (productModal.open) return document.querySelector(".modal--product");
      return document.querySelector(".cart-drawer.is-open");
    };
    const focusFirstControl = () => {
      const container = getContainer();
      const firstControl = container?.querySelector(FOCUSABLE_SELECTOR);
      firstControl?.focus({ preventScroll: true });
    };
    const frame = window.requestAnimationFrame(focusFirstControl);

    function trapFocus(event) {
      if (event.key !== "Tab") return;
      const container = getContainer();
      if (!container) return;
      const focusable = [...container.querySelectorAll(FOCUSABLE_SELECTOR)].filter((element) => element.getClientRects().length);
      if (!focusable.length) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", trapFocus);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", trapFocus);
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [activeCommerceOverlay, checkoutOpen, productModal.open]);

  useEffect(() => {
    if (!toast) {
      return undefined;
    }

    const timer = window.setTimeout(() => setToast(""), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const cartCount = cart.reduce((total, item) => total + item.qty, 0);

  function showToast(message) {
    setToast(message);
  }

  function openCart() {
    setProductModal(INITIAL_PRODUCT_MODAL);
    setCheckoutOpen(false);
    setCartOpen(true);
  }

  function closeCart() {
    setCartOpen(false);
  }

  function openProduct(productId) {
    const product = productsById.get(productId);
    if (!product) {
      return;
    }

    setCartOpen(false);
    setCheckoutOpen(false);
    setProductModal({
      open: true,
      productId,
      imageIndex: 0,
      size: product.sizes[0] || null,
      color: product.colors[0] || null,
      zoom: 1,
      panX: 0,
      panY: 0,
    });
  }

  function closeProduct() {
    imageDragRef.current = null;
    setImageDragging(false);
    setProductModal(INITIAL_PRODUCT_MODAL);
  }

  function toggleProductImageZoom() {
    setProductModal((current) => ({
      ...current,
      zoom: current.zoom > 1.02 ? 1 : PRODUCT_IMAGE_ZOOM,
      panX: 0,
      panY: 0,
    }));
  }

  function handleProductImagePointerDown(event) {
    if (productModal.zoom <= 1.02 || (event.pointerType === "mouse" && event.button !== 0)) return;
    const rect = event.currentTarget.getBoundingClientRect();
    imageDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: productModal.panX || 0,
      originY: productModal.panY || 0,
      maxX: Math.max(0, (rect.width * (productModal.zoom - 1)) / 2),
      maxY: Math.max(0, (rect.height * (productModal.zoom - 1)) / 2),
      moved: false,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setImageDragging(true);
  }

  function handleProductImagePointerMove(event) {
    const drag = imageDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;
    if (Math.abs(deltaX) > 4 || Math.abs(deltaY) > 4) drag.moved = true;
    if (!drag.moved) return;
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    setProductModal((current) => ({
      ...current,
      panX: clamp(drag.originX + deltaX, -drag.maxX, drag.maxX),
      panY: clamp(drag.originY + deltaY, -drag.maxY, drag.maxY),
    }));
  }

  function handleProductImagePointerUp(event) {
    const drag = imageDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.moved) suppressImageClickRef.current = true;
    imageDragRef.current = null;
    setImageDragging(false);
    event.currentTarget.releasePointerCapture?.(event.pointerId);
  }

  function handleProductImageClick() {
    if (suppressImageClickRef.current) {
      suppressImageClickRef.current = false;
      return;
    }
    toggleProductImageZoom();
  }

  function handleProductImageKeyDown(event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    toggleProductImageZoom();
  }

  function addToCart(product, options = {}) {
    if (product.status === "soon" || typeof product.price !== "number") {
      showToast("Este producto estará disponible próximamente.");
      return;
    }

    if (isSoldOut(product)) {
      requestProduct(product);
      return;
    }

    const item = {
      productId: product.id,
      size: options.size ?? product.sizes[0] ?? null,
      color: options.color ?? product.colors[0] ?? null,
      qty: 1,
    };
    const key = buildCartKey(item);

    setCart((current) => {
      const next = [...current];
      const existingIndex = next.findIndex((currentItem) => buildCartKey(currentItem) === key);

      if (existingIndex >= 0) {
        if (next[existingIndex].qty >= Number(product.stock)) {
          showToast(`Solo quedan ${product.stock} unidades disponibles.`);
          return current;
        }
        next[existingIndex] = {
          ...next[existingIndex],
          qty: next[existingIndex].qty + 1,
        };
        return next;
      }

      return [...next, item];
    });

    showToast(`${product.name} se agregó al carrito.`);
  }

  function updateQuantity(itemKey, delta) {
    setCart((current) =>
      current
        .map((item) => {
          const key = buildCartKey(item);
          if (key !== itemKey) {
            return item;
          }

          const product = productsById.get(item.productId);
          const nextQty = item.qty + delta;
          if (delta > 0 && product && nextQty > Number(product.stock)) {
            showToast(`Solo quedan ${product.stock} unidades de ${product.name}.`);
            return item;
          }
          return {
            ...item,
            qty: nextQty,
          };
        })
        .filter((item) => item.qty > 0),
    );
  }

  function removeItem(itemKey) {
    setCart((current) => current.filter((item) => buildCartKey(item) !== itemKey));
  }

  function clearCart() {
    setCart([]);
    showToast("Carrito vacío.");
  }

  function handleCheckoutOpen() {
    if (!cart.length) {
      showToast("Agrega productos al carrito antes de finalizar la compra.");
      return;
    }

    setCartOpen(false);
    setToast("");
    setCheckoutStep(1);
    setCheckoutOpen(true);
  }

  function requestProduct(product) {
    const message = `Hola, me interesa encargar ${product.name} de Asolea, actualmente agotado. ¿Podrían confirmarme disponibilidad y fecha estimada?`;
    window.open(buildWhatsAppUrl(message, content.branding), "_blank", "noopener,noreferrer");
  }

  function validateCheckoutDetails() {
    if (!cart.length) {
      showToast("Agrega productos al carrito antes de continuar.");
      return false;
    }

    if (!checkoutForm.name.trim() || !checkoutForm.phone.trim() || !checkoutForm.email.trim() || !checkoutForm.city.trim() || !checkoutForm.address.trim()) {
      showToast("Completa nombre, celular, correo, ciudad y dirección.");
      return false;
    }

    if (!/^\S+@\S+\.\S+$/.test(checkoutForm.email.trim())) {
      showToast("Escribe un correo electrónico válido.");
      return false;
    }

    if (checkoutForm.phone.replace(/\D/g, "").length < 7) {
      showToast("Escribe un número de celular válido.");
      return false;
    }

    return true;
  }

  async function confirmOrder() {
    if (orderSubmitting) return false;
    const whatsappWindow = window.open("about:blank", "_blank");
    setOrderSubmitting(true);

    try {
      const result = await createOrder({
        customer: checkoutForm,
        items: cartItems.map((item) => ({ productId: item.product.id, size: item.size, color: item.color, qty: item.qty })),
      });
      const message = buildCheckoutMessage(result.order);
      const url = buildWhatsAppUrl(message, content.branding);
      if (whatsappWindow) whatsappWindow.location.href = url;
      else window.location.href = url;

      showToast(THANK_YOU_MESSAGE);
      setCart([]);
      setCheckoutOpen(false);
      setCartOpen(false);
      setCheckoutStep(1);
      return true;
    } catch (error) {
      whatsappWindow?.close();
      showToast(error.message);
      return false;
    } finally {
      setOrderSubmitting(false);
    }
  }

  function sendSupportMessage() {
    window.open(buildWhatsAppUrl(SUPPORT_MESSAGE, content.branding), "_blank", "noopener,noreferrer");
  }

  function selectCategory(nextFilter) {
    setFilter(nextFilter);
    scrollToSection(content.sections.find((section) => section.type === "shop" && section.enabled !== false)?.id || "shop");
  }

  function handleNavClick() {
    setMobileNavOpen(false);
  }

  function enterStore() {
    introDismissedRef.current = true;
    setIntroOpen(false);
    window.setTimeout(() => document.querySelector(".cms-page-main")?.focus({ preventScroll: true }), 800);
  }

  function renderTitle(title) {
    const lines = String(title || "").split("\n");
    return lines.map((line, index) => (
      <span key={`${line}-${index}`}>{line}{index < lines.length - 1 ? <br /> : null}</span>
    ));
  }

  function renderSection(section) {
    const sectionProducts = (section.productIds || []).map((id) => productsById.get(id)).filter(Boolean);

    if (section.type === "hero") {
      return (
        <section className="hero" id={section.id} key={section.id}>
          <img className="hero__image" src={section.image} alt={section.title || "Portada Asolea"} />
          <RippleDistortion
            className="hero__ripple"
            src={section.image}
            brushSize={145}
            strength={0.035}
            swirl={0.32}
            rings={3}
            spread={3.2}
            fade={1.8}
            spacing={13}
            dispersion={0.018}
            glint={0.08}
            tint="#8fcbd3"
            tintAmount={0.08}
            grayscale={false}
            quality="low"
          />
          <div className="hero__overlay" aria-hidden="true" />
          <div className="hero__content">
            <div className="hero__copy">
              <span className="eyebrow">{section.eyebrow}</span>
              <h1>{renderTitle(section.title)}</h1>
              <p className="hero__lead">{section.description}</p>
            </div>
            <div className="hero__actions">
              {section.primaryLabel ? (
                <button className="button button--primary" type="button" onClick={() => scrollToSection(section.primaryTarget)}>
                  {section.primaryLabel}<span className="icon-slot" aria-hidden="true"><ArrowRight /></span>
                </button>
              ) : null}
              {section.secondaryLabel ? <button className="button button--light" type="button" onClick={() => scrollToSection(section.secondaryTarget)}>{section.secondaryLabel}</button> : null}
            </div>
            <ul className="hero__notes" aria-label="Características de Asolea">
              {(section.notes || HERO_NOTES).map((note) => <li key={note}>{note}</li>)}
            </ul>
          </div>
        </section>
      );
    }

    if (section.type === "categories") {
      return (
        <section className="band band--sand" id={section.id} key={section.id}>
          <div className="shell">
            <SectionHeader eyebrow={section.eyebrow} title={section.title} description={section.description} />
            <FadeContent blur duration={700} threshold={0.1}>
              <CategoryCarousel
                items={section.items || []}
                activeFilter={filter}
                onSelect={selectCategory}
                autoplay
                autoplayDelay={4200}
              />
            </FadeContent>
          </div>
        </section>
      );
    }

    if (section.type === "products") {
      return (
        <section className={`band ${section.tone === "sand" ? "band--sand" : "band--ivory"}`} id={section.id} key={section.id}>
          <div className="shell">
            <SectionHeader eyebrow={section.eyebrow} title={section.title} description={section.description} />
            <FadeContent blur duration={700} threshold={0.08}><div className={`product-grid ${sectionProducts.length === 1 ? "product-grid--single" : sectionProducts.length === 2 ? "product-grid--two" : ""}`}>{sectionProducts.map((product) => <ProductCard key={product.id} product={product} onOpen={openProduct} onQuickAdd={addToCart} />)}</div></FadeContent>
          </div>
        </section>
      );
    }

    if (section.type === "collection") {
      return (
        <section className="band band--collection" id={section.id} key={section.id}>
          <div className="shell collection-gallery__intro">
            <div className="collection-gallery__copy">
              <span className="eyebrow">{section.eyebrow}</span>
              <h2>{renderTitle(section.title)}</h2>
            </div>
            <div className="collection-gallery__description">
              <p>{section.description}</p>
              {section.interactionHint ? <span>{section.interactionHint}</span> : null}
            </div>
          </div>
          <div className="collection-gallery__stage">
            <CircularGallery
              items={sectionProducts.map((product) => ({ id: product.id, image: product.images[0], text: product.name }))}
              bend={2.4}
              textColor="#fff9f2"
              borderRadius={0.065}
              font="600 28px Fraunces"
              scrollSpeed={2.1}
              scrollEase={0.055}
              onItemClick={(item) => openProduct(item.id)}
            />
          </div>
        </section>
      );
    }

    if (section.type === "shop") {
      return (
        <section className="band band--shop" id={section.id} key={section.id}>
          <div className="shell">
            <SectionHeader
              eyebrow={section.eyebrow}
              title={section.title}
              description={section.description}
              right={<div className="segmented-control" role="group" aria-label="Filtrar productos">{filters.map((item) => <button key={item} className={`segmented-control__item ${filter === item ? "is-active" : ""}`} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>)}</div>}
            />
            <FadeContent blur duration={700} threshold={0.08}><div className={`product-grid product-grid--shop ${filteredProducts.length === 1 ? "product-grid--single" : filteredProducts.length === 2 ? "product-grid--two" : ""}`} aria-live="polite">{filteredProducts.map((product) => <ProductCard key={product.id} product={product} onOpen={openProduct} onQuickAdd={addToCart} />)}</div></FadeContent>
          </div>
        </section>
      );
    }

    if (section.type === "about") {
      return (
        <section className={`band band--about ${section.imageSide === "left" ? "is-image-left" : ""}`} id={section.id} key={section.id}>
          <div className="shell about-layout">
            <div className="about-layout__copy"><span className="eyebrow">{section.eyebrow}</span><h2>{renderTitle(section.title)}</h2>{(section.paragraphs || []).map((paragraph, index) => <p key={`${paragraph.slice(0, 20)}-${index}`}>{paragraph}</p>)}</div>
            <div className="about-layout__visual"><img className="about-layout__image" src={section.image} alt={section.title} loading="lazy" /></div>
          </div>
        </section>
      );
    }

    if (section.type === "sizeGuide") {
      return (
        <section className="band band--size-guide" id={section.id} key={section.id}>
          <div className="shell size-guide-layout">
            <div className="size-guide-layout__copy"><span className="eyebrow">{section.eyebrow}</span><h2>{renderTitle(section.title)}</h2><p>{section.description}</p><button className="button button--dark" type="button" onClick={() => sendSupportMessage()}>{section.buttonLabel || "Necesito ayuda con mi talla"}<span className="icon-slot" aria-hidden="true"><WhatsAppIcon /></span></button></div>
            <button className="size-guide-layout__visual" type="button" onClick={() => window.open(section.image, "_blank", "noopener,noreferrer")} aria-label="Abrir guía de tallas en tamaño completo"><img src={section.image} alt="Guía de tallas Asolea con medidas de busto, cintura y cadera" loading="lazy" /><span>{section.openLabel || "Ver guía completa"} <ZoomIn /></span></button>
          </div>
        </section>
      );
    }

    if (section.type === "faq") {
      return (
        <section className="band band--faq" id={section.id} key={section.id}>
          <div className="shell"><div className="section-head"><div><span className="eyebrow">{section.eyebrow}</span><h2>{renderTitle(section.title)}</h2></div><p>{section.description}</p></div><div className="faq-list">{(section.items || []).map((faq, index) => <details key={faq.id || index}><summary>{faq.question}</summary><p>{faq.answer}</p></details>)}</div></div>
        </section>
      );
    }

    if (section.type === "instagram") {
      const posts = section.posts || [];
      const visiblePosts = posts.length <= 3 ? posts : Array.from({ length: 3 }, (_, offset) => posts[(instagramIndex + offset) % posts.length]);
      return (
        <section className="band band--instagram" id={section.id} key={section.id}>
          <div className="shell">
            <div className="section-head section-head--split"><div><span className="eyebrow">{section.eyebrow}</span><h2>{renderTitle(section.title)}</h2></div><a className="button button--dark button--inline" href={content.branding.instagramUrl} target="_blank" rel="noreferrer"><span className="icon-slot" aria-hidden="true"><Camera /></span>{section.buttonLabel || "Seguir la marca"}<span className="icon-slot" aria-hidden="true"><ExternalLink /></span></a></div>
            <div className="instagram-carousel"><button className="instagram-carousel__control" type="button" onClick={() => setInstagramIndex((current) => (current - 1 + posts.length) % posts.length)} disabled={posts.length <= 3} aria-label="Publicaciones anteriores"><ChevronLeft /></button><FadeContent blur duration={700} threshold={0.1}><div className="instagram-grid" aria-live="polite">{visiblePosts.map((post, index) => <article className="instagram-card" key={`${post.id || post.title}-${instagramIndex}-${index}`}><img src={post.image} alt={post.title} loading="lazy" /><div className="instagram-card__overlay"><strong>{post.title}</strong><span>{post.caption}</span></div></article>)}</div></FadeContent><button className="instagram-carousel__control" type="button" onClick={() => setInstagramIndex((current) => (current + 1) % posts.length)} disabled={posts.length <= 3} aria-label="Siguientes publicaciones"><ChevronRight /></button></div>
          </div>
        </section>
      );
    }

    if (section.type === "custom") {
      return (
        <section className={`band cms-custom cms-custom--${section.tone || "coral"}`} id={section.id} key={section.id}>
          <div className="shell cms-custom__layout">
            <div className="cms-custom__copy"><span className="eyebrow">{section.eyebrow}</span><h2>{renderTitle(section.title)}</h2><p>{section.body || section.description}</p>{section.buttonLabel ? <button className="button button--dark" type="button" onClick={() => scrollToSection(String(section.buttonTarget || "").replace(/^#/, ""))}>{section.buttonLabel}<span className="icon-slot" aria-hidden="true"><ArrowRight /></span></button> : null}</div>
            {section.image ? <img className="cms-custom__image" src={section.image} alt={section.title} loading="lazy" /> : null}
          </div>
        </section>
      );
    }

    return null;
  }

  return (
    <div className="page-shell">
      <AnimatePresence>{introOpen && content.welcome.enabled !== false ? <WelcomeExperience onEnter={enterStore} content={content.welcome} brandName={content.branding.name} wordmark={content.branding.wordmark} /> : null}</AnimatePresence>

      <div className="page-shell__base" aria-hidden={introOpen || activeCommerceOverlay ? "true" : undefined} inert={introOpen || activeCommerceOverlay}>
        <a className="skip-link" href="#main-content">Saltar al contenido</a>

      <Ferrofluid
        className="page-ferrofluid"
        colors={FERROFLUID_COLORS}
        backgroundColor="#fff9f2"
        speed={0.13}
        scale={1.85}
        turbulence={0.72}
        fluidity={0.16}
        rimWidth={0.25}
        sharpness={2.8}
        shimmer={0.55}
        glow={1.6}
        flowDirection="down"
        opacity={0.52}
        mouseStrength={0.72}
        mouseRadius={0.2}
        mouseDampening={0.22}
        dpr={0.65}
      />

      <header className="site-header">
        <div className="site-header__surface">
          <div className="site-header__inner">
            <div className="site-header__brand">
              <a className="brand-mark" href="#inicio" aria-label="Ir al inicio">
                <img className="brand-logo brand-logo--header" src={content.branding.wordmark || ASOLEA_ASSETS.wordmark} alt={content.branding.name} />
              </a>
            </div>

            <button
              className="icon-button site-header__menu-toggle"
              type="button"
              onClick={() => setMobileNavOpen((current) => !current)}
              aria-label={mobileNavOpen ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={mobileNavOpen}
            >
              <span className="icon-slot" aria-hidden="true">
                {mobileNavOpen ? <X /> : <Menu />}
              </span>
            </button>

            <nav className={`site-nav ${mobileNavOpen ? "is-open" : ""}`} aria-label="Navegación principal">
              {content.sections.filter((section) => section.enabled !== false && section.navLabel).map((section) => (
                <a href={`#${section.id}`} onClick={handleNavClick} key={section.id}>{section.navLabel}</a>
              ))}
            </nav>

            <button className="icon-button cart-launch" type="button" onClick={openCart} aria-label={`Abrir carrito, ${cartCount} ${cartCount === 1 ? "producto" : "productos"}`}>
              <span className="icon-slot" aria-hidden="true">
                <ShoppingBag />
              </span>
              <span className="cart-count" data-cart-count>
                {cartCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="cms-page-main" id="main-content" tabIndex={-1}>
        {content.sections.filter((section) => section.enabled !== false).map(renderSection)}
      </main>

      {/* Previous static layout retained only as a migration reference.
        <section className="hero" id="inicio">
          <img
            className="hero__image"
            src={ASOLEA_ASSETS.hero}
            alt="Escena editorial de Asolea junto al mar al atardecer"
          />
          <div className="hero__overlay" aria-hidden="true" />

          <div className="hero__content">
            <div className="hero__copy">
              <span className="eyebrow">Resort swimwear · Colombia</span>
              <h1>El verano<br />te queda bien.</h1>
              <p className="hero__lead">
                Descubre una colección diseñada para acompañarte en cada viaje, cada atardecer y cada instante bajo
                el sol. Piezas elegantes, versátiles y atemporales, creadas para mujeres que disfrutan el verano con
                confianza, estilo y autenticidad.
              </p>
            </div>

            <div className="hero__actions">
              <ClickSpark sparkColor="#f6b647" sparkCount={12} sparkRadius={28} duration={420}>
                <StarBorder
                  as="button"
                  type="button"
                  color="#f6b647"
                  speed="3s"
                  className="star-border-button"
                  onClick={() => scrollToSection("destacados")}
                >
                  Comprar ahora
                  <span className="icon-slot" aria-hidden="true">
                    <ArrowRight />
                  </span>
                </StarBorder>
              </ClickSpark>

              <button className="button button--light" type="button" onClick={() => scrollToSection("coleccion")}>
                Ver nueva colección
              </button>
            </div>

            <ul className="hero__notes" aria-label="Características de Asolea">
              {HERO_NOTES.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="band band--sand" id="tienda">
          <div className="shell">
            <SectionHeader
              eyebrow="Tienda"
              title="Explora la colección"
              description="Una experiencia visual, limpia y muy clara para descubrir bikinis, enterizos, pareos y lo que viene después."
            />

            <FadeContent blur duration={700} threshold={0.1}>
              <div className="category-grid" id="category-grid">
                {CATEGORY_TILES.map((tile) => (
                  <button
                    key={tile.filter}
                    className={`category-tile ${tile.wide ? "category-tile--wide" : ""} ${
                      filter === tile.filter ? "is-active" : ""
                    }`}
                    type="button"
                    onClick={() => selectCategory(tile.filter)}
                  >
                    <img src={tile.image} alt="" aria-hidden="true" loading="lazy" />
                    <span className="category-tile__overlay">
                      <span className="category-tile__eyebrow">{tile.eyebrow}</span>
                      <strong>{tile.title}</strong>
                    </span>
                  </button>
                ))}
              </div>
            </FadeContent>
          </div>
        </section>

        <section className="band band--ivory" id="destacados">
          <div className="shell">
            <SectionHeader
              eyebrow="Productos destacados"
              title="Las piezas que definen la temporada"
              description="Selecciones pensadas para abrir la colección con el tono de Asolea: sofisticación, calma y una sensación inmediata de vacaciones."
            />

            <FadeContent blur duration={700} threshold={0.08}>
              <div className="product-grid">
                {featuredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onOpen={openProduct}
                    onQuickAdd={addToCart}
                  />
                ))}
              </div>
            </FadeContent>
          </div>
        </section>

        <section className="band band--collection" id="coleccion">
          <div className="shell collection-layout">
            <div className="collection-layout__visual">
              <img
                className="collection-layout__image"
                src={ASOLEA_ASSETS.enterizos}
                alt="Nueva colección Asolea en una piscina infinita"
                loading="lazy"
              />
            </div>

            <div className="collection-layout__copy">
              <span className="eyebrow">Nueva colección</span>
              <h2>Piezas pensadas para el viaje perfecto</h2>
              <p>
                Una selección que mezcla marfil, arena, coral y azul océano para construir una colección serena,
                luminosa y muy visual.
              </p>

              <FadeContent blur duration={650} threshold={0.12}>
                <div className="product-grid product-grid--compact">
                  {newCollectionProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onOpen={openProduct}
                      onQuickAdd={addToCart}
                    />
                  ))}
                </div>
              </FadeContent>
            </div>
          </div>
        </section>

        <section className="band band--shop" id="shop">
          <div className="shell">
            <SectionHeader
              eyebrow="Tienda"
              title="Compra por categoría"
              description="Filtra la colección y revisa cada pieza con sus fotos, tallas, colores, precio y disponibilidad."
              right={
                <div className="segmented-control" id="category-filters" role="tablist" aria-label="Filtrar productos">
                  {FILTERS.map((item) => (
                    <button
                      key={item}
                      className={`segmented-control__item ${filter === item ? "is-active" : ""}`}
                      type="button"
                      onClick={() => setFilter(item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              }
            />

            <FadeContent blur duration={700} threshold={0.08}>
              <div className="product-grid product-grid--shop" id="shop-grid" aria-live="polite">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onOpen={openProduct}
                    onQuickAdd={addToCart}
                  />
                ))}
              </div>
            </FadeContent>
          </div>
        </section>

        <section className="band band--about" id="nosotros">
          <div className="shell about-layout">
            <div className="about-layout__copy">
              <span className="eyebrow">Nosotros</span>
              <h2>Elegancia que acompaña cada viaje</h2>
              <p>
                Creemos que cada mujer merece vivir el verano con confianza, elegancia y libertad. Por eso diseñamos
                piezas que realzan la belleza natural, combinando siluetas atemporales, detalles cuidadosamente
                seleccionados y una calidad pensada para acompañarte en cada destino.
              </p>
              <p>
                Más que vestidos de baño, creamos experiencias para esos momentos que se convierten en recuerdos: un
                amanecer frente al mar, una tarde bajo el sol, una escapada inesperada o unas vacaciones soñadas.
              </p>
              <p>
                Cada colección está inspirada en la sofisticación, la calidez del verano y la esencia de una mujer que
                disfruta cada instante con autenticidad.
              </p>
              <p>
                En Asolea creemos que la elegancia no necesita exagerar; se refleja en los pequeños detalles, en la
                calidad de cada prenda y en la confianza con la que la llevas.
              </p>
              <p>Bienvenida a Asolea, donde el sol viste elegancia y cada mujer brilla con luz propia.</p>
            </div>

            <div className="about-layout__visual">
              <img
                className="about-layout__image"
                src={ASOLEA_ASSETS.pareos}
                alt="Asolea en una terraza frente al mar durante el atardecer"
                loading="lazy"
              />
            </div>
          </div>
        </section>

        <section className="band band--faq" id="preguntas">
          <div className="shell">
            <div className="section-head">
              <div>
                <span className="eyebrow">Preguntas frecuentes</span>
                <h2>Todo lo que necesitas antes de comprar</h2>
              </div>
              <p>Respuestas rápidas para que el proceso sea claro, elegante y sin fricción.</p>
            </div>

            <div className="faq-list">
              {FAQS.map((faq) => (
                <details key={faq.question}>
                  <summary>{faq.question}</summary>
                  <p>{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="band band--instagram" id="instagram">
          <div className="shell">
            <div className="section-head section-head--split">
              <div>
                <span className="eyebrow">Instagram</span>
                <h2>Lo último de Asolea</h2>
              </div>

              <a
                className="button button--dark button--inline"
                href={CONFIG.instagramUrl}
                target="_blank"
                rel="noreferrer"
              >
                <span className="icon-slot" aria-hidden="true">
                  <Camera />
                </span>
                Seguir la marca
                <span className="icon-slot" aria-hidden="true">
                  <ExternalLink />
                </span>
              </a>
            </div>

            <FadeContent blur duration={700} threshold={0.1}>
              <div className="instagram-grid" id="instagram-grid" aria-live="polite">
                {INSTAGRAM_POSTS.map((post) => (
                  <article className="instagram-card" key={post.title}>
                    <img src={post.image} alt={post.title} loading="lazy" />
                    <div className="instagram-card__overlay">
                      <strong>{post.title}</strong>
                      <span>{post.caption}</span>
                    </div>
                  </article>
                ))}
              </div>
            </FadeContent>
          </div>
        </section>
      </main> */}

      <footer className="site-footer">
        <div className="shell site-footer__inner">
          <div>
            <strong className="brand-mark brand-mark--footer"><img className="brand-logo brand-logo--footer" src={content.branding.wordmark || ASOLEA_ASSETS.wordmark} alt={content.branding.name} /></strong>
            {content.branding.subtitle ? <span className="site-footer__subtitle">{content.branding.subtitle}</span> : null}
            <p>{content.branding.footerText}</p>
            {content.branding.email ? <a className="site-footer__email" href={`mailto:${content.branding.email}`}>{content.branding.email}</a> : null}
          </div>
          <div className="site-footer__links">
            {content.sections.filter((section) => section.enabled !== false && section.navLabel).slice(0, 4).map((section) => <a href={`#${section.id}`} key={section.id}>{section.navLabel}</a>)}
          </div>
        </div>
      </footer>

      <a className="whatsapp-fab" href={buildWhatsAppUrl(SUPPORT_MESSAGE, content.branding)} target="_blank" rel="noreferrer" aria-label="Abrir WhatsApp">
        <span className="icon-slot" aria-hidden="true">
          <WhatsAppIcon />
        </span>
        <span className="whatsapp-fab__label" aria-hidden="true">WhatsApp</span>
      </a>
      </div>

      <AnimatePresence>
        {activeCommerceOverlay ? (
          <motion.button
            className="overlay"
            type="button"
            aria-label="Cerrar capas abiertas"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (checkoutOpen) {
                setCheckoutOpen(false);
                return;
              }

              if (productModal.open) {
                setProductModal(INITIAL_PRODUCT_MODAL);
                return;
              }

              setCartOpen(false);
            }}
          />
        ) : null}
      </AnimatePresence>

      <aside
        className={`cart-drawer ${cartOpen ? "is-open" : ""} ${checkoutOpen ? "is-checkout-hidden" : ""}`}
        aria-hidden={!cartOpen}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-dialog-title"
      >
        <div className="drawer__header">
          <div>
            <span className="eyebrow">Carrito</span>
            <h2 id="cart-dialog-title">Tu selección</h2>
          </div>
          <button className="icon-button" type="button" onClick={closeCart} aria-label="Cerrar carrito">
            <span className="icon-slot" aria-hidden="true">
              <X />
            </span>
          </button>
        </div>

        <div className="drawer__body">
          {!cartItems.length ? (
            <div className="drawer__empty">
              <p>No has agregado productos todavía.</p>
              <p>Explora la colección y vuelve aquí cuando quieras finalizar tu pedido.</p>
            </div>
          ) : (
            cartItems.map((item) => (
              <div className="drawer-item" key={buildCartKey(item)}>
                <img className="drawer-item__image" src={item.product.images[0]} alt={item.product.name} loading="lazy" />

                <div className="drawer-item__body">
                  <h3 className="drawer-item__title">{item.product.name}</h3>
                  <p className="drawer-item__meta">{item.variant}</p>
                  <p className="drawer-item__meta">
                    Cantidad: {item.qty}
                    <br />
                    <span className="drawer-item__price">{formatMoney(item.lineTotal)}</span>
                  </p>
                  <button className="card-action" type="button" onClick={() => openProduct(item.product.id)}>
                    Ver producto
                  </button>
                </div>

                <div className="drawer-item__actions">
                  <div className="quantity-stepper">
                    <button
                      className="icon-button"
                      type="button"
                      onClick={() => updateQuantity(buildCartKey(item), -1)}
                      aria-label={`Disminuir cantidad de ${item.product.name}`}
                    >
                      <span className="icon-slot" aria-hidden="true">
                        <Minus />
                      </span>
                    </button>
                    <span>{item.qty}</span>
                    <button
                      className="icon-button"
                      type="button"
                      onClick={() => updateQuantity(buildCartKey(item), 1)}
                      aria-label={`Aumentar cantidad de ${item.product.name}`}
                    >
                      <span className="icon-slot" aria-hidden="true">
                        <Plus />
                      </span>
                    </button>
                  </div>

                  <button
                    className="icon-button"
                    type="button"
                    onClick={() => removeItem(buildCartKey(item))}
                    aria-label={`Eliminar ${item.product.name}`}
                  >
                    <span className="icon-slot" aria-hidden="true">
                      <Trash2 />
                    </span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="drawer__footer">
          <div className="drawer__total">
            <span>Subtotal</span>
            <strong>{formatMoney(subtotal)}</strong>
          </div>
          <p className="drawer__note">
            Completa tus datos, realiza el pago y envía el comprobante por WhatsApp para verificar tu compra.
          </p>
          <div className="drawer__actions">
            <button className="button button--dark" type="button" onClick={handleCheckoutOpen}>
              Finalizar compra
              <span className="icon-slot" aria-hidden="true">
                <Send />
              </span>
            </button>
            <button className="button button--light" type="button" onClick={clearCart}>
              Vaciar carrito
            </button>
          </div>
        </div>
      </aside>

      <AnimatePresence>
        {productModal.open && selectedProduct ? (
          <div className="modal modal--product" role="dialog" aria-modal="true" aria-labelledby="product-dialog-title">
            <motion.div
              className="modal__panel"
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.22 }}
            >
              <button className="icon-button modal__close" type="button" onClick={closeProduct} aria-label="Cerrar detalle">
                <span className="icon-slot" aria-hidden="true">
                  <X />
                </span>
              </button>

              <div className="modal__content">
                <div className="modal__grid">
                  <div className="modal__media">
                    <div
                      className={`modal__media-main ${productModal.zoom > 1.02 ? "is-zooming" : ""} ${imageDragging ? "is-dragging" : ""}`}
                      role="button"
                      tabIndex={0}
                      aria-label={productModal.zoom > 1.02 ? "Arrastrar para mover la foto. Haz clic para salir del zoom." : "Hacer zoom en la foto"}
                      onClick={handleProductImageClick}
                      onKeyDown={handleProductImageKeyDown}
                      onPointerDown={handleProductImagePointerDown}
                      onPointerMove={handleProductImagePointerMove}
                      onPointerUp={handleProductImagePointerUp}
                      onPointerCancel={handleProductImagePointerUp}
                    >
                      <img
                        src={selectedProduct.images[productModal.imageIndex] || selectedProduct.images[0]}
                        alt={selectedProduct.name}
                        draggable="false"
                        style={{ transform: `translate3d(${productModal.panX || 0}px, ${productModal.panY || 0}px, 0) scale(${productModal.zoom})` }}
                      />
                      <span className="modal__zoom-hint">
                        <span className="icon-slot" aria-hidden="true">
                          <ZoomIn />
                        </span>
                        {productModal.zoom > 1.02 ? "Arrastra para mover" : "Clic para ampliar"}
                      </span>
                      <span className="modal__media-counter" aria-live="polite">
                        {productModal.imageIndex + 1} / {selectedProduct.images.length}
                      </span>
                    </div>

                    <div className="modal__thumbs" aria-label="Fotos del producto">
                      {selectedProduct.images.map((image, index) => (
                        <button
                          key={image}
                          className={`modal__thumb ${productModal.imageIndex === index ? "is-active" : ""}`}
                          type="button"
                          onClick={() => setProductModal((current) => ({ ...current, imageIndex: index, zoom: 1, panX: 0, panY: 0 }))}
                          aria-label={`Ver foto ${index + 1} de ${selectedProduct.name}`}
                          aria-current={productModal.imageIndex === index ? "true" : undefined}
                        >
                          <img src={image} alt="" aria-hidden="true" loading="lazy" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="modal__info">
                    <div>
                      <span className="modal__section-label">{selectedProduct.category}</span>
                      <h2 id="product-dialog-title">{selectedProduct.name}</h2>
                    </div>

                    <div className="modal__price">
                      {typeof selectedProduct.price === "number"
                        ? formatMoney(selectedProduct.price)
                        : "Próximamente"}
                    </div>

                    <p className="modal__description">{selectedProduct.description}</p>

                    <span
                      className={`modal__stock ${selectedProduct.status === "soon" ? "is-soon" : isSoldOut(selectedProduct) ? "is-soldout" : ""}`}
                    >
                      <span className="status__icon" aria-hidden="true"><AvailabilityIcon product={selectedProduct} /></span>
                      {availabilityLabel(selectedProduct)}
                    </span>

                    <div>
                      <span className="modal__section-label">Colores disponibles</span>
                      <div className="variant-group">
                        {selectedProduct.colors.map((color) => (
                          <button
                            key={color}
                            className={`swatch ${productModal.color === color ? "is-selected" : ""}`}
                            type="button"
                            style={{ backgroundColor: getColorHex(color) }}
                            onClick={() => setProductModal((current) => ({ ...current, color }))}
                            aria-label={`Seleccionar color ${color}`}
                            title={color}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="modal__section-label">Tallas</span>
                      <div className="variant-group">
                        {(selectedProduct.sizes.length ? selectedProduct.sizes : ["Única"]).map((size) => (
                          <button
                            key={size}
                            className={`size-chip ${productModal.size === size ? "is-selected" : ""}`}
                            type="button"
                            onClick={() => setProductModal((current) => ({ ...current, size }))}
                          >
                            {size}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="modal__footer-actions">
                      {selectedProduct.status === "soon" ? (
                        <button
                          className="button button--dark"
                          type="button"
                          onClick={() => window.open(buildWhatsAppUrl(`Hola, me interesa ${selectedProduct.name} de ${content.branding.name}.`, content.branding), "_blank", "noopener,noreferrer")}
                        >
                          Consultar lanzamiento
                          <span className="icon-slot" aria-hidden="true">
                            <WhatsAppIcon />
                          </span>
                        </button>
                      ) : isSoldOut(selectedProduct) ? (
                        <button className="button button--dark" type="button" onClick={() => requestProduct(selectedProduct)}>
                          Encargar por WhatsApp
                          <span className="icon-slot" aria-hidden="true"><WhatsAppIcon /></span>
                        </button>
                      ) : (
                        <button
                          className="button button--dark"
                          type="button"
                          onClick={() =>
                            addToCart(selectedProduct, {
                              size: productModal.size || selectedProduct.sizes[0] || null,
                              color: productModal.color || selectedProduct.colors[0] || null,
                            })
                          }
                        >
                          Agregar al carrito
                          <span className="icon-slot" aria-hidden="true">
                            <ShoppingBag />
                          </span>
                        </button>
                      )}

                      <button className="button button--light" type="button" onClick={closeProduct}>
                        Cerrar
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {checkoutOpen ? (
          <div className="modal modal--checkout" role="dialog" aria-modal="true" aria-labelledby="checkout-dialog-title">
            <motion.div
              className="modal__panel modal__panel--checkout"
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.22 }}
            >
              <button
                className="icon-button modal__close"
                type="button"
                onClick={() => setCheckoutOpen(false)}
                aria-label="Cerrar checkout"
              >
                <span className="icon-slot" aria-hidden="true">
                  <X />
                </span>
              </button>

              <div className="modal__content modal__content--checkout">
                <div className="checkout-intro">
                  <span className="eyebrow">Compra segura y asistida</span>
                  <h2 id="checkout-dialog-title">Finaliza tu pedido</h2>
                  <p>Completa los tres pasos. El pedido quedará pendiente hasta que Asolea verifique tu comprobante.</p>
                </div>

                <Stepper
                  initialStep={checkoutStep}
                  onStepChange={setCheckoutStep}
                  onBeforeNext={(step) => (step === 1 ? validateCheckoutDetails() : true)}
                  onFinalStepCompleted={confirmOrder}
                  stepLabels={["Envío", "Revisión", "Pago"]}
                  disableStepIndicators
                  backButtonText="Volver"
                  nextButtonText={(step) => (step === 1 ? "Revisar pedido" : "Proceder al pago")}
                  completeButtonText={orderSubmitting ? "Creando pedido…" : "Confirmar y abrir WhatsApp"}
                  backButtonProps={{ disabled: orderSubmitting }}
                  nextButtonProps={{ disabled: orderSubmitting }}
                >
                  <Step>
                    <div className="checkout-step__heading">
                      <span className="eyebrow">Contacto y entrega</span>
                      <h3>¿Dónde enviamos tu pedido?</h3>
                      <p>Usaremos estos datos únicamente para confirmar la compra y coordinar la entrega.</p>
                    </div>
                    <form className="checkout-form" onSubmit={(event) => event.preventDefault()}>
                      <div className="checkout-form__grid">
                        <label className="field"><span>Nombre completo</span><input autoComplete="name" value={checkoutForm.name} onChange={(event) => setCheckoutForm((current) => ({ ...current, name: event.target.value }))} required /></label>
                        <label className="field"><span>Celular</span><input type="tel" inputMode="tel" autoComplete="tel" value={checkoutForm.phone} onChange={(event) => setCheckoutForm((current) => ({ ...current, phone: event.target.value }))} required /></label>
                        <label className="field"><span>Correo</span><input type="email" inputMode="email" autoComplete="email" value={checkoutForm.email} onChange={(event) => setCheckoutForm((current) => ({ ...current, email: event.target.value }))} required /></label>
                        <label className="field"><span>Ciudad</span><input autoComplete="address-level2" value={checkoutForm.city} onChange={(event) => setCheckoutForm((current) => ({ ...current, city: event.target.value }))} required /></label>
                      </div>
                      <label className="field"><span>Dirección</span><input autoComplete="street-address" value={checkoutForm.address} onChange={(event) => setCheckoutForm((current) => ({ ...current, address: event.target.value }))} required /></label>
                      <label className="field"><span>Observaciones <small>(opcional)</small></span><textarea value={checkoutForm.notes} onChange={(event) => setCheckoutForm((current) => ({ ...current, notes: event.target.value }))} placeholder="Apartamento, indicaciones de entrega o alguna nota para tu pedido." /></label>
                    </form>
                  </Step>

                  <Step>
                    <div className="checkout-step__heading">
                      <span className="eyebrow">Revisión final</span>
                      <h3>Confirma tu pedido</h3>
                      <p>Comprueba los productos, la dirección y el valor exacto antes de continuar al pago.</p>
                    </div>
                    <div className="checkout-summary">
                      <strong>Resumen del pedido</strong>
                      <div className="checkout-summary__items">
                        {cartItems.map((item) => (
                          <div className="checkout-summary__row" key={buildCartKey(item)}>
                            <span>{item.product.name}{item.variant ? ` · ${item.variant}` : ""} × {item.qty}</span>
                            <strong>{formatMoney(item.lineTotal)}</strong>
                          </div>
                        ))}
                      </div>
                      <div className="checkout-summary__row"><span>Subtotal</span><strong>{formatMoney(subtotal)}</strong></div>
                      <div className="checkout-summary__row"><span>Envío</span><strong>{shippingFee > 0 ? formatMoney(shippingFee) : "Sin costo adicional"}</strong></div>
                      <div className="checkout-summary__row checkout-summary__row--total"><span>Total a pagar</span><strong>{formatMoney(orderTotal)}</strong></div>
                    </div>
                    <div className="checkout-contact-review">
                      <div><span>Cliente</span><strong>{checkoutForm.name}</strong><small>{checkoutForm.phone} · {checkoutForm.email}</small></div>
                      <div><span>Entrega</span><strong>{checkoutForm.city}</strong><small>{checkoutForm.address}</small></div>
                    </div>
                  </Step>

                  <Step>
                    <div className="checkout-step__heading">
                      <span className="eyebrow">Transferencia bancaria</span>
                      <h3>{content.payment.title}</h3>
                      <p>{content.payment.instructions}</p>
                    </div>
                    <div className="payment-step">
                      <div className="payment-step__grid">
                        <img className="payment-step__qr" src={content.payment.qrImage} alt={`Código QR de pago ${content.payment.bankName}`} />
                        <div className="payment-step__details">
                          <span className="eyebrow">Datos para pagar</span>
                          <h3>{content.payment.bankName}</h3>
                          <dl><div><dt>Número de cuenta</dt><dd>{content.payment.accountNumber}</dd></div><div><dt>Tipo de cuenta</dt><dd>{content.payment.accountType}</dd></div><div><dt>Llave Bre-B</dt><dd>{content.payment.brebKey}</dd></div><div><dt>Valor exacto</dt><dd>{formatMoney(orderTotal)}</dd></div></dl>
                          <p><CheckCircle2 /> Después de pagar, confirma el pedido y adjunta manualmente el comprobante en WhatsApp.</p>
                        </div>
                      </div>
                    </div>
                  </Step>
                </Stepper>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      {toast ? (
        <div className="toast is-visible" role="status" aria-live="polite" aria-atomic="true">
          {toast}
        </div>
      ) : null}
    </div>
  );
}

function ProductCard({ product, onOpen, onQuickAdd }) {
  const quickAddDisabled = product.status === "soon" || typeof product.price !== "number";
  const quickAddLabel = product.status === "soon"
    ? `${product.name} estará disponible próximamente`
    : isSoldOut(product)
      ? `Encargar ${product.name} por WhatsApp`
      : `Agregar ${product.name} al carrito`;

  return (
    <article className="product-card">
      <button
        className="product-card__media"
        type="button"
        onClick={() => onOpen(product.id)}
        aria-label={`Ver detalles de ${product.name}`}
      >
        <img src={product.images[0]} alt={product.name} loading="lazy" />
        <span className="product-card__badge">
          {product.status === "soon" ? "Próximamente" : isSoldOut(product) ? "Agotado · Por encargo" : product.featured ? "Destacado" : availabilityLabel(product)}
        </span>
      </button>

      <div className="product-card__body">
        <span className="product-card__category">{product.category}</span>
        <h3 className="product-card__title">{product.name}</h3>
        <p className="product-card__description">{product.description}</p>

        <div className="product-card__meta">
          {product.colors.slice(0, 3).map((color) => (
            <span className="chip" key={color}>
              {color}
            </span>
          ))}
          {(product.sizes.length ? product.sizes : ["Única"]).slice(0, 3).map((size) => (
            <span className="chip" key={size}>
              {size}
            </span>
          ))}
        </div>

        <div className="product-card__footer">
          <div>
            <strong className="price">{formatMoney(product.price)}</strong>
            <span className={`status ${product.status === "soon" ? "is-soon" : isSoldOut(product) ? "is-soldout" : "is-available"}`}>
              <span className="status__icon" aria-hidden="true"><AvailabilityIcon product={product} /></span>
              {availabilityLabel(product)}
            </span>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button className="card-action" type="button" onClick={() => onOpen(product.id)}>
              Detalles
            </button>
            <button
              className="icon-button"
              type="button"
              disabled={quickAddDisabled}
              onClick={() => onQuickAdd(product)}
              aria-label={quickAddLabel}
              title={quickAddDisabled ? quickAddLabel : undefined}
            >
              <span className="icon-slot" aria-hidden="true">
                {isSoldOut(product) ? <WhatsAppIcon /> : <ShoppingBag />}
              </span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export default App;
