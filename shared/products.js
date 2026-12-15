// =====================================================================
//  ROAST – zentrale Produkt- und Shop-Daten
//  Diese Datei wird vom Shop (Browser) UND von der Kasse (Server) gelesen.
//  Preise NUR hier ändern. Die Kasse rechnet immer mit diesen Werten,
//  nicht mit dem, was der Browser schickt.
// =====================================================================

export const SHOP = {
  name: "ROAST",
  currency: "CHF",
  orderEmail: "roast@businesspiazza.ch",
  instagram: "roa_stcafe",
  shippingFee: 15.0,          // Versand pro Bestellung (CHF)
  pickupAllowed: true,        // Abholung an der ESC La Neuveville
  vatNote: {
    de: "Preise in CHF inkl. 2,6 % MwSt.",
    fr: "Prix en CHF, TVA 2,6 % incluse.",
  },
};

// Varianten: gleiche Reihenfolge wie auf dem Bestellformular
export const VARIANTS = [
  { id: "bohnen-250",   type: "bohnen",   size: "250 g",      img: "250" },
  { id: "bohnen-500",   type: "bohnen",   size: "500 g",      img: "500" },
  { id: "gemahlen-250", type: "gemahlen", size: "250 g",      img: "250" },
  { id: "gemahlen-500", type: "gemahlen", size: "500 g",      img: "500" },
  { id: "kapseln-20",   type: "kapseln",  size: "20 Kapseln", img: "kapseln" },
];

// Preise aus dem offiziellen ROAST-Bestellformular (CHF)
export const COFFEES = [
  {
    id: "plaisir",
    name: "Café Plaisir",
    color: "#6f9a2b",
    prices: { "bohnen-250": 11.0, "bohnen-500": 18.5, "gemahlen-250": 11.0, "gemahlen-500": 18.5, "kapseln-20": 14.5 },
  },
  {
    id: "kafee",
    name: "Café Ka'Fee",
    color: "#a0287a",
    prices: { "bohnen-250": 11.0, "bohnen-500": 18.5, "gemahlen-250": 11.0, "gemahlen-500": 18.5, "kapseln-20": 14.5 },
  },
  {
    id: "bonjour",
    name: "Café Bonjour",
    color: "#e07b12",
    prices: { "bohnen-250": 10.0, "bohnen-500": 16.5, "gemahlen-250": 10.0, "gemahlen-500": 16.5, "kapseln-20": 13.5 },
  },
  {
    id: "reine",
    name: "Café Espresso la Reine",
    color: "#7a5a3a",
    prices: { "bohnen-250": 10.0, "bohnen-500": 16.5, "gemahlen-250": 10.0, "gemahlen-500": 16.5, "kapseln-20": 13.5 },
  },
];

// Hilfsfunktionen -----------------------------------------------------
export const SKU_SEP = "__";
export const sku = (coffeeId, variantId) => `${coffeeId}${SKU_SEP}${variantId}`;

export function findItem(skuId) {
  const [coffeeId, variantId] = String(skuId).split(SKU_SEP);
  const coffee = COFFEES.find((c) => c.id === coffeeId);
  const variant = VARIANTS.find((v) => v.id === variantId);
  if (!coffee || !variant || coffee.prices[variantId] == null) return null;
  return { sku: skuId, coffee, variant, price: coffee.prices[variantId] };
}

export const MAX_QTY_PER_ITEM = 50;
