export const COLOR_SWATCHES = {
  Negro: "#242424",
  Blanco: "#ffffff",
  Marfil: "#f8f5ef",
  Arena: "#eaddc8",
  Café: "#795548",
  Chocolate: "#4b3a32",
  Rosado: "#e9a3b5",
  Rojo: "#c83e4d",
  Coral: "#e98a72",
  "Coral atardecer": "#e98a72",
  Naranja: "#ed8b3a",
  Amarillo: "#f2c94c",
  Verde: "#468568",
  Azul: "#3975c6",
  "Azul océano": "#3f6f88",
  Lila: "#b49bd3",
  Morado: "#8051a6",
  Gris: "#92999f",
};

export function colorKey(label) {
  return String(label).trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

const colorAliases = {
  "blanco marfil": "Marfil",
  beige: "Arena",
  marron: "Café",
  rosa: "Rosado",
};

const normalizedSwatches = Object.fromEntries(
  Object.entries(COLOR_SWATCHES).map(([name, hex]) => [colorKey(name), hex]),
);

export function getColorHex(label) {
  const key = colorKey(label);
  if (/^#[\da-f]{6}$/.test(key)) return key;
  return normalizedSwatches[key] || COLOR_SWATCHES[colorAliases[key]] || "#c7a46a";
}
