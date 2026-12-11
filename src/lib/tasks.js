export const SORT_OPTIONS = [
  { id: "recent", label: "Plus récentes" },
  { id: "alpha", label: "A → Z" },
  { id: "open", label: "À faire d'abord" },
];

export function pairKey(a, b) {
  return [a, b].filter(Boolean).sort().join("_");
}

export function sortTasks(tasks, sort) {
  const list = [...tasks];
  if (sort === "alpha") return list.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
  if (sort === "open") {
    return list.sort((a, b) => {
      if (!!a.completed !== !!b.completed) return a.completed ? 1 : -1;
      return new Date(b.created_date || 0) - new Date(a.created_date || 0);
    });
  }
  return list.sort((a, b) => new Date(b.created_date || 0) - new Date(a.created_date || 0));
}

export function formatDue(dateStr) {
  if (!dateStr) return "";
  const date = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("fr-FR", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
}

export function displayName(user) {
  return user?.full_name?.trim() || user?.email?.split("@")[0] || "Quelqu'un";
}

export function firstName(user) {
  return displayName(user).split(" ")[0];
}

export function initial(user) {
  return displayName(user).charAt(0).toUpperCase();
}