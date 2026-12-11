import {
  Apple,
  Baby,
  Banana,
  Beer,
  Beef,
  Brush,
  Cake,
  Candy,
  Carrot,
  Cat,
  Cherry,
  Citrus,
  Coffee,
  Cookie,
  CookingPot,
  Croissant,
  CupSoda,
  Dog,
  Drumstick,
  Egg,
  Fish,
  Flame,
  Flower,
  Grape,
  Ham,
  IceCreamCone,
  Leaf,
  Martini,
  Microwave,
  Milk,
  Nut,
  Package,
  PawPrint,
  Pizza,
  Popcorn,
  Refrigerator,
  Salad,
  Sandwich,
  ShoppingBasket,
  ShoppingCart,
  Snowflake,
  Soup,
  Sparkles,
  SprayCan,
  Store,
  Utensils,
  Wheat,
  Wine,
} from "lucide-react";

// Every icon a category can wear, keyed by a short name kept with the category.
export const CATEGORY_ICON_CHOICES = {
  apple: Apple,
  banana: Banana,
  carrot: Carrot,
  cherry: Cherry,
  citrus: Citrus,
  grape: Grape,
  salad: Salad,
  leaf: Leaf,
  wheat: Wheat,
  croissant: Croissant,
  cake: Cake,
  cookie: Cookie,
  candy: Candy,
  "ice-cream-cone": IceCreamCone,
  fish: Fish,
  beef: Beef,
  drumstick: Drumstick,
  ham: Ham,
  egg: Egg,
  milk: Milk,
  coffee: Coffee,
  "cup-soda": CupSoda,
  wine: Wine,
  beer: Beer,
  martini: Martini,
  soup: Soup,
  utensils: Utensils,
  pizza: Pizza,
  sandwich: Sandwich,
  popcorn: Popcorn,
  baby: Baby,
  dog: Dog,
  cat: Cat,
  "paw-print": PawPrint,
  flower: Flower,
  "spray-can": SprayCan,
  brush: Brush,
  sparkles: Sparkles,
  "shopping-basket": ShoppingBasket,
  "shopping-cart": ShoppingCart,
  store: Store,
  package: Package,
  snowflake: Snowflake,
  refrigerator: Refrigerator,
  microwave: Microwave,
  "cooking-pot": CookingPot,
  nut: Nut,
  flame: Flame,
};

// The icon of each section of the store, keyed like GROCERY_CATEGORIES.
export const CATEGORY_ICONS = {
  produce: Apple,
  bakery: Croissant,
  fish: Fish,
  dairy: Milk,
  deli: Ham,
  aisles: ShoppingBasket,
  fridge: Refrigerator,
  frozen: Snowflake,
};

// A category, or the id of one: the icon it shows, if any.
export const categoryIcon = (category) => {
  if (!category) return null;
  if (typeof category === "string") return CATEGORY_ICONS[category] || CATEGORY_ICON_CHOICES[category] || null;
  return CATEGORY_ICONS[category.id] || CATEGORY_ICON_CHOICES[category.icon] || null;
};

// Words a category is likely written with, from the most precise to the most general.
const KEYWORDS = [
  [["creme glacee", "glace", "sorbet", "gelato"], "ice-cream-cone"],
  [["poisson", "fruit de mer", "crevette", "homard", "crabe", "saumon", "moule"], "fish"],
  [["charcuterie", "jambon", "saucisse", "salami", "pate", "bacon"], "ham"],
  [["viande", "boucherie", "boeuf", "porc", "poulet", "volaille", "agneau"], "beef"],
  [["fromage", "laitier", "lait", "yaourt", "yogourt", "beurre", "creme"], "milk"],
  [["oeuf", "oeufs"], "egg"],
  [["boulangerie", "pain", "baguette", "croissant", "viennoiserie", "brioche"], "croissant"],
  [["patisserie", "gateau", "dessert", "tarte"], "cake"],
  [["biscuit", "galette", "craquelin"], "cookie"],
  [["bonbon", "chocolat", "sucrerie", "gaterie", "confiserie"], "candy"],
  [["fruit", "verger", "pomme", "banane", "orange", "raisin"], "apple"],
  [["legume", "legumineuse", "verdure", "crudite", "salade", "tomate", "carotte", "oignon"], "carrot"],
  [["fleur", "plante", "jardin", "bouquet"], "flower"],
  [["cafe", "the", "infusion", "tisane", "espresso"], "coffee"],
  [["boisson", "jus", "eau", "soda", "limonade", "energisante"], "cup-soda"],
  [["vin", "sangria", "champagne"], "wine"],
  [["biere", "microbrasserie"], "beer"],
  [["alcool", "apero", "spiritueux", "cocktail"], "martini"],
  [["collation", "chips", "croustille", "grignotine", "popcorn"], "popcorn"],
  [["noix", "arachide", "amande", "graine", "cajou"], "nut"],
  [["pizza"], "pizza"],
  [["sandwich", "sous-marin", "wrap"], "sandwich"],
  [["surgel", "congel", "glacon"], "snowflake"],
  [["frigo", "refrigere", "refrigeration", "frais", "charcuterie fraiche"], "refrigerator"],
  [["micro-onde", "pret a manger", "traiteur", "repas"], "microwave"],
  [["soupe", "bouillon", "potage"], "soup"],
  [["cuisine", "vaisselle", "ustensile", "maison", "accessoire"], "cooking-pot"],
  [["bebe", "poupon", "couche", "biberon"], "baby"],
  [["chien", "chiot", "chat", "chaton", "animal", "litiere", "patee"], "paw-print"],
  [["nettoyage", "menage", "lessive", "detergent", "savon", "desinfectant"], "spray-can"],
  [["hygiene", "cosmetique", "soin", "shampoing", "dentifrice", "toilette", "beaute"], "sparkles"],
  [["pharmacie", "medicament", "sante", "vitamine", "pilule"], "brush"],
  [["papier", "essuie", "mouchoir", "sac", "emballage"], "package"],
  [["epice", "epices", "sauce", "huile", "vinaigre", "condiment", "assaisonnement"], "flame"],
  [["pate", "pates", "riz", "cereal", "farine", "conserve", "epicerie", "allee"], "shopping-basket"],
  [["bio", "naturel", "vegan", "vegetarien", "sans gluten"], "leaf"],
  [["magasin", "epicerie du coin", "depanneur", "marche"], "store"],
];

const fold = (value) =>
  String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

// The icon a category gets from the name it was written with.
export function guessCategoryIcon(label) {
  const text = fold(label);
  if (!text) return "shopping-basket";
  for (const [words, icon] of KEYWORDS) {
    if (words.some((word) => text.includes(word))) return icon;
  }
  return "shopping-basket";
}