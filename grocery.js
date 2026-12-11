// Measures that belong to the quantity, in the order they must be tried.
const UNIT_RE =
  /^(c\.\s*à\s*soupe|cuillères?\s*à\s*soupe|c\.\s*à\s*café|cuillères?\s*à\s*café|cuillères?|cuillère|tasses?|tasse|gousses?|gousse|tranches?|branche|branches?|bottes?|botte|pincées?|pincée|boîtes?|boîte|sachets?|sachet|paquets?|paquet|pots?|pot|bouteilles?|bouteille|verres?|verre|pièces?|pièce|portions?|portion|feuilles?|feuille|filets?|filet|kg|grammes?|gr|g|mg|ml|cl|dl|litres?|litre|l)\b/i;

const LINKER_RE = /^(?:de|des|du|d['’]|d\s*['’])\s*/i;

// "500 g de farine" → { quantity: "500 g", name: "farine" }
export function parseIngredient(text) {
  const raw = String(text ?? "").trim();
  const lead = raw.match(/^(\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?)\s*(.*)$/);
  if (!lead) return { quantity: "", name: raw };

  const number = lead[1];
  let rest = lead[2];
  let quantity = number;

  const unit = rest.match(UNIT_RE);
  if (unit) {
    quantity = `${number} ${unit[0]}`;
    rest = rest.slice(unit[0].length).trim();
  }

  const name = rest.replace(LINKER_RE, "").trim();
  return name ? { quantity, name } : { quantity: "", name: raw };
}

// "de farine", "d'huile", "du sel": the article in front of the ingredient is dropped.
const LEADING_ARTICLE = /^(?:de la |de l’|de l'|des |du |de |d’|d')/i;

// An article name always starts with a capital: "farine" → "Farine".
export function capitalize(text) {
  const value = String(text ?? "").trim();
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : "";
}

// Same ingredient written two ways compares equal: "  Farine  Tout-Usage " → "farine tout-usage".
export function normalizeIngredient(text) {
  return String(text ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

// "(1 3/4 tasse) de crème" → "crème": the parenthetical and the article behind it are dropped.
export function cleanIngredientName(text) {
  return String(text ?? "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(LEADING_ARTICLE, "")
    .trim();
}

// A grocery item keeps both parts in its title: "1 gousse - ail" → quantity + name.
// A second quantity between parentheses belongs to the quantity too:
// "430 ml - (1 3/4 tasse) de crème 35 %" → "430 ml - 1 3/4 tasse" + "Crème 35 %".
export function splitGroceryTitle(title) {
  const raw = String(title ?? "");
  const index = raw.indexOf(" - ");
  if (index <= 0) return { quantity: "", name: capitalize(raw) };

  const quantity = raw.slice(0, index).trim();
  const rest = raw.slice(index + 3).trim();
  const parenthetical = rest.match(/^\(([^)]+)\)\s*(.+)$/);
  if (parenthetical) {
    const name = parenthetical[2].trim().replace(LEADING_ARTICLE, "").trim();
    return { quantity: `${quantity} - ${parenthetical[1].trim()}`, name: capitalize(name || rest) };
  }
  return { quantity, name: capitalize(rest || raw) };
}

// Sections d'une épicerie classique : chaque ingrédient approuvé peut être rangé dans l'une d'elles.
export const GROCERY_CATEGORIES = [
  { id: "produce", label: "Fruits et légumes" },
  { id: "bakery", label: "Boulangerie" },
  { id: "fish", label: "Poissonnerie" },
  { id: "dairy", label: "Produits laitiers" },
  { id: "deli", label: "Charcuterie" },
  { id: "aisles", label: "Allées" },
  { id: "fridge", label: "Frigos" },
  { id: "frozen", label: "Congélateurs" },
];

export const GROCERY_CATEGORY_IDS = GROCERY_CATEGORIES.map((entry) => entry.id);

// The main grocery chains people shop in around here.
export const GROCERY_BANNERS = [
  "Loblaws",
  "Metro",
  "Costco",
  "No Frills",
  "Superstore",
  "Walmart",
  "FreshCo",
  "Safeway",
  "Shoppers Drug Mart",
  "Market Garden",
];