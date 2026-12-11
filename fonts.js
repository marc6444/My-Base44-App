export const FONTS = [
  { id: "inter", name: "Inter", mood: "Sans-serif", family: '"Inter", system-ui, sans-serif' },
  { id: "manrope", name: "Manrope", mood: "Sans-serif", family: '"Manrope", system-ui, sans-serif' },
  { id: "dmsans", name: "DM Sans", mood: "Sans-serif", family: '"DM Sans", system-ui, sans-serif' },
  { id: "karla", name: "Karla", mood: "Sans-serif", family: '"Karla", system-ui, sans-serif' },
  { id: "space", name: "Space Grotesk", mood: "Sans-serif", family: '"Space Grotesk", system-ui, sans-serif' },
  { id: "fraunces", name: "Fraunces", mood: "Serif", family: '"Fraunces", Georgia, serif' },
  { id: "cormorant", name: "Cormorant Garamond", mood: "Serif", family: '"Cormorant Garamond", Georgia, serif' },
  { id: "playfair", name: "Playfair Display", mood: "Serif", family: '"Playfair Display", Georgia, serif' },
  { id: "dmserif", name: "DM Serif Display", mood: "Serif", family: '"DM Serif Display", Georgia, serif' },
  { id: "lora", name: "Lora", mood: "Serif", family: '"Lora", Georgia, serif' },
];

export const fontById = (id) => FONTS.find((font) => font.id === id) ?? null;