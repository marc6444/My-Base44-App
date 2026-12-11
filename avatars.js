export const AVATAR_COLORS = [
  { id: "sauge", label: "Sauge", className: "avatar-sauge" },
  { id: "argile", label: "Argile", className: "avatar-argile" },
  { id: "miel", label: "Miel", className: "avatar-miel" },
  { id: "ciel", label: "Ciel", className: "avatar-ciel" },
  { id: "prune", label: "Prune", className: "avatar-prune" },
  { id: "corail", label: "Corail", className: "avatar-corail" },
];

export const AVATAR_COLOR_IDS = AVATAR_COLORS.map((color) => color.id);

export function avatarClass(colorId) {
  return (AVATAR_COLORS.find((color) => color.id === colorId) ?? AVATAR_COLORS[0]).className;
}

// Each collaborator gets a distinct colour by default, so two people sharing the
// same initial still look different. A colour chosen in the list menu wins.
export function memberColors(members, stored) {
  const colors = {};
  (members ?? []).forEach((member, index) => {
    const saved = (stored ?? []).find((entry) => entry.user_id === member.id);
    colors[member.id] = saved?.color ?? AVATAR_COLORS[index % AVATAR_COLORS.length].id;
  });
  return colors;
}

// Same idea for the supermarkets of a grocery list: one colour each, editable.
export function storeColors(stores, stored) {
  const colors = {};
  (stores ?? []).forEach((store, index) => {
    const saved = (stored ?? []).find((entry) => entry.store === store);
    colors[store] = saved?.color ?? AVATAR_COLORS[index % AVATAR_COLORS.length].id;
  });
  return colors;
}