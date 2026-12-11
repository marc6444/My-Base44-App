export const DEFAULT_THEME = "sage";

export const THEMES = [
  {
    id: "sage",
    name: "Sage",
    mood: "Sage & cream",
    heading: "'Cormorant Garamond', Georgia, serif",
    swatch: { bg: "#F5F2E9", surface: "#FDFBF4", ink: "#35453C", accent: "#809580" },
  },
  {
    id: "linen",
    name: "Linen",
    mood: "Warm paper",
    heading: "'Fraunces', Georgia, serif",
    swatch: { bg: "#F8F4EC", surface: "#FFFDF9", ink: "#2A241E", accent: "#A85C3C" },
  },
  {
    id: "midnight",
    name: "Midnight",
    mood: "After hours",
    heading: "'Playfair Display', Georgia, serif",
    swatch: { bg: "#0F1626", surface: "#1A2334", ink: "#F1ECE0", accent: "#D3AE5C" },
  },
  {
    id: "blush",
    name: "Blush",
    mood: "Soft rose",
    heading: "'DM Serif Display', Georgia, serif",
    swatch: { bg: "#FBF1ED", surface: "#FFFFFF", ink: "#331D28", accent: "#A64D66" },
  },
  {
    id: "studio",
    name: "Studio",
    mood: "Cool light",
    heading: "'Space Grotesk', system-ui, sans-serif",
    swatch: { bg: "#EFF1F7", surface: "#FFFFFF", ink: "#1B1F2E", accent: "#4C56D6" },
  },
];

export const themeById = (id) => THEMES.find((t) => t.id === id) ?? THEMES[0];