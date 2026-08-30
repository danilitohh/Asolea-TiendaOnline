import {
  ASOLEA_ASSETS,
  CATEGORY_TILES,
  CONFIG,
  FAQS,
  FEATURED_IDS,
  INSTAGRAM_POSTS,
  NEW_COLLECTION_IDS,
  PRODUCTS,
} from "./data";

export const SECTION_TYPES = [
  { value: "hero", label: "Portada" },
  { value: "categories", label: "Categorías" },
  { value: "products", label: "Selección de productos" },
  { value: "collection", label: "Colección editorial" },
  { value: "shop", label: "Tienda completa" },
  { value: "about", label: "Texto + imagen" },
  { value: "faq", label: "Preguntas frecuentes" },
  { value: "instagram", label: "Galería / Instagram" },
  { value: "custom", label: "Sección promocional" },
];

export const DEFAULT_CMS_CONTENT = {
  schemaVersion: 1,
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
    script: "Hola, sol",
    title: "Bienvenida\na Asolea",
    description:
      "Una colección inspirada en el coral del atardecer, la profundidad del océano y la libertad de sentirte increíble bajo el sol.",
    buttonLabel: "Ir a comprar",
    mainImage: ASOLEA_ASSETS.welcomeIvory,
    accentImage: ASOLEA_ASSETS.welcomeCoral,
    stamp: "Resort · Swim · Sun",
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
      primaryTarget: "destacados",
      secondaryLabel: "Ver nueva colección",
      secondaryTarget: "coleccion",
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
      id: "destacados",
      type: "products",
      enabled: true,
      navLabel: "Destacados",
      eyebrow: "Productos destacados",
      title: "Las piezas que definen la temporada",
      description:
        "Selecciones pensadas para abrir la colección con el tono de Asolea: sofisticación, calma y una sensación inmediata de vacaciones.",
      productIds: [...FEATURED_IDS],
      tone: "ivory",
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
      image: ASOLEA_ASSETS.enterizos,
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
      id: "nosotros",
      type: "about",
      enabled: true,
      navLabel: "Nosotros",
      eyebrow: "Nosotros",
      title: "Elegancia que acompaña cada viaje",
      image: ASOLEA_ASSETS.pareos,
      paragraphs: [
        "Creemos que cada mujer merece vivir el verano con confianza, elegancia y libertad. Por eso diseñamos piezas que realzan la belleza natural, combinando siluetas atemporales, detalles cuidadosamente seleccionados y una calidad pensada para acompañarte en cada destino.",
        "Más que vestidos de baño, creamos experiencias para esos momentos que se convierten en recuerdos: un amanecer frente al mar, una tarde bajo el sol, una escapada inesperada o unas vacaciones soñadas.",
        "Cada colección está inspirada en la sofisticación, la calidez del verano y la esencia de una mujer que disfruta cada instante con autenticidad.",
        "En Asolea creemos que la elegancia no necesita exagerar; se refleja en los pequeños detalles, en la calidad de cada prenda y en la confianza con la que la llevas.",
        "Bienvenida a Asolea, donde el sol viste elegancia y cada mujer brilla con luz propia.",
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

  return {
    ...defaults,
    ...remote,
    branding: { ...defaults.branding, ...(remote.branding || {}) },
    welcome: { ...defaults.welcome, ...(remote.welcome || {}) },
    sections: Array.isArray(remote.sections) ? remote.sections : defaults.sections,
    products: Array.isArray(remote.products) ? remote.products : defaults.products,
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
  if (type === "collection") return { ...common, image: ASOLEA_ASSETS.hero, productIds: [] };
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
    };
  }
  if (type === "shop") return common;

  return {
    ...common,
    body: common.description,
    image: ASOLEA_ASSETS.hero,
    buttonLabel: "Descubrir",
    buttonTarget: "shop",
    tone: "coral",
  };
}
