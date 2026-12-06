import {
  ASOLEA_ASSETS,
  CATEGORY_TILES,
  CONFIG,
  FAQS,
  HERO_NOTES,
  DEFAULT_WHATSAPP_CONTACT,
  INSTAGRAM_POSTS,
  NEW_COLLECTION_IDS,
  PRODUCTS,
} from "./data";

const LEGACY_WHATSAPP_NUMBER = "573045509172";

export const SECTION_TYPES = [
  { value: "hero", label: "Portada" },
  { value: "categories", label: "Categorías" },
  { value: "products", label: "Selección de productos" },
  { value: "collection", label: "Colección editorial" },
  { value: "shop", label: "Tienda completa" },
  { value: "sizeGuide", label: "Guía de tallas" },
  { value: "about", label: "Texto + imagen" },
  { value: "faq", label: "Preguntas frecuentes" },
  { value: "instagram", label: "Galería / Instagram" },
  { value: "custom", label: "Sección promocional" },
];

export const DEFAULT_CMS_CONTENT = {
  schemaVersion: 2,
  updatedAt: null,
  branding: {
    name: "Asolea",
    wordmark: ASOLEA_ASSETS.wordmark,
    subtitle: "Colección resort",
    footerText: "Pedidos por WhatsApp, revisión manual y atención personalizada para cada compra.",
    whatsappNumber: CONFIG.whatsappNumber,
    email: CONFIG.email,
    instagramUrl: CONFIG.instagramUrl,
  },
  welcome: {
    enabled: true,
    eyebrow: "Desde el Caribe, para ti",
    title: "Bienvenida\na Asolea",
    description:
      "Una colección inspirada en el coral del atardecer, la profundidad del océano y la libertad de sentirte increíble bajo el sol.",
    buttonLabel: "Ir a comprar",
    mainImage: ASOLEA_ASSETS.welcomeIvory,
    accentImage: ASOLEA_ASSETS.welcomeCoral,
    stamp: "Resort · Swim · Sun",
  },
  payment: {
    enabled: true,
    title: "Realiza el pago de tu pedido",
    instructions: "Escanea el código QR o utiliza los datos bancarios. Después, continúa a WhatsApp y adjunta allí el comprobante de pago.",
    qrImage: ASOLEA_ASSETS.paymentQr,
    bankName: "Bancolombia",
    accountType: "Ahorros",
    accountNumber: "31188287614",
    brebKey: "@nataliav4621",
    shippingFee: 0,
  },
  sections: [
    {
      id: "inicio",
      type: "hero",
      enabled: true,
      navLabel: "Inicio",
      eyebrow: "Resort swimwear · Colombia",
      title: "El verano\nte queda bien.",
      description:
        "Descubre una colección diseñada para acompañarte en cada viaje, cada atardecer y cada instante bajo el sol. Piezas elegantes, versátiles y atemporales, creadas para mujeres que disfrutan el verano con confianza, estilo y autenticidad.",
      image: ASOLEA_ASSETS.hero,
      primaryLabel: "Comprar ahora",
      primaryTarget: "shop",
      secondaryLabel: "Ver nueva colección",
      secondaryTarget: "coleccion",
      notes: [...HERO_NOTES],
    },
    {
      id: "tienda",
      type: "categories",
      enabled: true,
      navLabel: "Tienda",
      eyebrow: "Tienda",
      title: "Explora la colección",
      description:
        "Una experiencia visual, limpia y muy clara para descubrir bikinis, enterizos, pareos y lo que viene después.",
      items: CATEGORY_TILES.map((tile) => ({ ...tile })),
    },
    {
      id: "coleccion",
      type: "collection",
      enabled: true,
      navLabel: "Colección",
      eyebrow: "Nueva colección",
      title: "Piezas pensadas para el viaje perfecto",
      description:
        "Una selección que mezcla marfil, arena, coral y azul océano para construir una colección serena, luminosa y muy visual.",
      interactionHint: "Arrastra para explorar · Selecciona una pieza para verla en detalle",
      productIds: [...NEW_COLLECTION_IDS],
    },
    {
      id: "shop",
      type: "shop",
      enabled: true,
      navLabel: "Comprar",
      eyebrow: "Tienda",
      title: "Compra por categoría",
      description: "Filtra la colección y revisa cada pieza con sus fotos, tallas, colores, precio y disponibilidad.",
    },
    {
      id: "guia-tallas",
      type: "sizeGuide",
      enabled: true,
      navLabel: "Guía de tallas",
      eyebrow: "Encuentra tu talla",
      title: "Una guía para elegir con confianza",
      description: "Compara tus medidas de busto, cintura y cadera antes de elegir. Si estás entre dos tallas, escríbenos por WhatsApp y te asesoramos.",
      image: ASOLEA_ASSETS.sizeGuide,
      buttonLabel: "Necesito ayuda con mi talla",
      openLabel: "Ver guía completa",
    },
    {
      id: "nosotros",
      type: "about",
      enabled: true,
      navLabel: "Nosotros",
      eyebrow: "Nosotros",
      title: "El sol es nuestro destino.\nLa elegancia, nuestra esencia.",
      image: ASOLEA_ASSETS.pareos,
      paragraphs: [
        "En Asolea creemos que el verano no se trata solo de vestirlo, sino de sentirlo.",
        "Creamos piezas para mujeres que disfrutan el sol, el mar y esos momentos que merecen quedarse para siempre. Diseños que combinan feminidad, sofisticación y libertad, pensados para acompañarte desde una escapada espontánea hasta ese viaje que llevabas tanto tiempo soñando.",
        "Cada pieza nace de una mirada por los detalles, los tonos del verano y la belleza de lo simple.",
        "Porque para nosotras, la verdadera elegancia no necesita llamar la atención.\nSe siente. Se refleja. Se lleva.",
        "ASOLEA",
      ],
      imageSide: "right",
    },
    {
      id: "preguntas",
      type: "faq",
      enabled: true,
      navLabel: "Preguntas frecuentes",
      eyebrow: "Preguntas frecuentes",
      title: "Todo lo que necesitas antes de comprar",
      description: "Respuestas rápidas para que el proceso sea claro, elegante y sin fricción.",
      items: FAQS.map((item) => ({ ...item, id: createCmsId("faq") })),
    },
    {
      id: "instagram",
      type: "instagram",
      enabled: true,
      navLabel: "Instagram",
      eyebrow: "Instagram",
      title: "Lo último de Asolea",
      buttonLabel: "Seguir la marca",
      posts: INSTAGRAM_POSTS.map((post) => ({ ...post, id: createCmsId("post") })),
    },
  ],
  products: PRODUCTS.map((product) => ({ ...product, images: [...product.images], colors: [...product.colors], sizes: [...product.sizes] })),
};

export function createCmsId(prefix = "item") {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

export function cloneCmsContent(content = DEFAULT_CMS_CONTENT) {
  return JSON.parse(JSON.stringify(content));
}

export function normalizeCmsContent(remote) {
  const defaults = cloneCmsContent();

  if (!remote || typeof remote !== "object") {
    return defaults;
  }

  const needsMigration = Number(remote.schemaVersion || 1) < 2;
  let sections = Array.isArray(remote.sections) ? remote.sections : defaults.sections;

  if (needsMigration) {
    const defaultAbout = defaults.sections.find((section) => section.id === "nosotros");
    const defaultSizeGuide = defaults.sections.find((section) => section.id === "guia-tallas");
    sections = sections
      .filter((section) => section.id !== "destacados")
      .map((section) => {
        if (section.id === "inicio") return { ...section, primaryTarget: section.primaryTarget === "destacados" ? "shop" : section.primaryTarget };
        if (section.id === "nosotros") return { ...section, title: defaultAbout.title, paragraphs: defaultAbout.paragraphs };
        return section;
      });

    if (!sections.some((section) => section.id === "guia-tallas")) {
      const aboutIndex = sections.findIndex((section) => section.id === "nosotros");
      const insertAt = aboutIndex >= 0 ? aboutIndex : sections.length;
      sections = [...sections.slice(0, insertAt), defaultSizeGuide, ...sections.slice(insertAt)];
    }
  }

  const products = (Array.isArray(remote.products) ? remote.products : defaults.products).map((product) => {
    if (Number.isFinite(Number(product.stock))) return { ...product, stock: Math.max(0, Number(product.stock)) };
    const stock = product.status === "available" ? (String(product.availability).includes("Últimas") ? 3 : 10) : 0;
    return { ...product, stock };
  });

  const remoteWhatsApp = String(remote.branding?.whatsappNumber || "").trim();
  const whatsappNumber = !remoteWhatsApp || remoteWhatsApp === LEGACY_WHATSAPP_NUMBER
    ? (CONFIG.whatsappNumber || DEFAULT_WHATSAPP_CONTACT)
    : remoteWhatsApp;

  return {
    ...defaults,
    ...remote,
    schemaVersion: 2,
    branding: {
      ...defaults.branding,
      ...(remote.branding || {}),
      whatsappNumber: needsMigration ? defaults.branding.whatsappNumber : whatsappNumber,
    },
    welcome: { ...defaults.welcome, ...(remote.welcome || {}) },
    payment: { ...defaults.payment, ...(remote.payment || {}) },
    sections,
    products,
  };
}

export function createSection(type) {
  const id = createCmsId(type);
  const common = {
    id,
    type,
    enabled: true,
    navLabel: "Nueva sección",
    eyebrow: "Asolea",
    title: "Nueva sección",
    description: "Edita el contenido de esta sección desde el panel administrador.",
  };

  if (type === "categories") return { ...common, items: [] };
  if (type === "products") return { ...common, productIds: [], tone: "ivory" };
  if (type === "collection") return { ...common, interactionHint: "Arrastra para explorar · Selecciona una pieza para verla en detalle", productIds: [] };
  if (type === "about") return { ...common, image: ASOLEA_ASSETS.pareos, paragraphs: [common.description], imageSide: "right" };
  if (type === "faq") return { ...common, items: [] };
  if (type === "instagram") return { ...common, posts: [], buttonLabel: "Seguir la marca" };
  if (type === "hero") {
    return {
      ...common,
      image: ASOLEA_ASSETS.hero,
      primaryLabel: "Comprar ahora",
      primaryTarget: "shop",
      secondaryLabel: "Conocer más",
      secondaryTarget: "nosotros",
      notes: [...HERO_NOTES],
    };
  }
  if (type === "shop") return common;
  if (type === "sizeGuide") return { ...common, image: ASOLEA_ASSETS.sizeGuide, buttonLabel: "Necesito ayuda con mi talla", openLabel: "Ver guía completa" };

  return {
    ...common,
    body: common.description,
    image: ASOLEA_ASSETS.hero,
    buttonLabel: "Descubrir",
    buttonTarget: "shop",
    tone: "coral",
  };
}
