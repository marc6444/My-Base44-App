import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { capitalize, normalizeIngredient, splitGroceryTitle } from "@/lib/grocery";

function rowsOf(result) {
  return Array.isArray(result) ? result : result?.items ?? [];
}

const clean = (value) => String(value ?? "").trim().replace(/\s+/g, " ").slice(0, 120);

// Confirming an article of the grocery list: its ingredient and quantity are kept
// as the format reused the next time the same ingredient is added.
export const verifyGroceryItem = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      taskId: z.string().min(1),
      ingredient: z.string().max(120).optional(),
      quantity: z.string().max(120).optional(),
      note: z.string().max(120).optional(),
      verified: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { user } = context;
    const db = context.getBase44().asServiceRole;

    const task = await db.entities.Task.get(data.taskId).catch(() => null);
    if (!task || !(task.members ?? []).includes(user.id)) return { error: "Cet article n'existe plus." };

    // The note is the article's own wording, kept as it was written.
    if (data.note !== undefined) await db.entities.Task.update(task.id, { notes: clean(data.note) });

    const source = clean(task.title);
    if (!source) return { error: "Ajoutez d'abord le nom de l'ingrédient." };

    // A correction names the ingredient itself; a plain check trusts the current split.
    const correcting = data.ingredient !== undefined;
    const parsed = splitGroceryTitle(source);
    const ingredient = capitalize(clean(correcting ? data.ingredient : parsed.name));
    if (!ingredient) return { error: "Il faut au moins un mot pour l'ingrédient." };
    const quantity = clean(correcting ? data.quantity : parsed.quantity);

    // The format follows the people of the list, so a partner gets it too.
    const members = (task.members ?? []).includes(user.id) ? task.members : [...(task.members ?? []), user.id];
    const key = normalizeIngredient(ingredient);

    // Unticking takes the ingredient back out of the approved list.
    if (data.verified === false) {
      await db.entities.Task.update(task.id, { verified: false, ingredient: "", quantity: "" });
      const saved = rowsOf(await db.entities.IngredientFormat.filter({ key, members: user.id }));
      if (saved.length > 0) {
        await db.entities.IngredientFormat.deleteMany({ id: { $in: saved.map((row) => row.id) } });
      }
      return { ok: true, verified: false, ingredient: "", quantity: "" };
    }

    // The confirmed split is the display: the article keeps its original title and
    // shows the ingredient and quantity saved here, exactly as they were chosen.
    await db.entities.Task.update(task.id, { verified: true, ingredient, quantity });

    const existing = rowsOf(await db.entities.IngredientFormat.filter({ key, members: user.id }, { limit: 1 }))[0];
    const format = { source: normalizeIngredient(source), key, ingredient, quantity, members };
    if (existing) await db.entities.IngredientFormat.update(existing.id, format);
    else await db.entities.IngredientFormat.create(format);

    // The general habit is kept: a parenthetical group left out of the quantity is
    // ignored from then on, so the next ingredients arrive already split that way.
    if (correcting && /\([^)]*\)/.test(source) && !/[()]/.test(quantity)) {
      await db.entities.User.update(user.id, { grocery_ignore_parenthetical: true });
    }

    return { ok: true, verified: true, ingredient, quantity, note: clean(data.note ?? task.notes ?? "") };
  });

// The format approved for an ingredient, matched on the whole line or on its name alone.
function matchFormat(rows, title, name) {
  const source = normalizeIngredient(title);
  const key = normalizeIngredient(name);
  return rows.find((row) => row.source && row.source === source) ?? rows.find((row) => row.key === key) ?? null;
}

const myFormats = async (db, userId) =>
  rowsOf(await db.entities.IngredientFormat.filter({ members: userId }, { limit: 500 }));

// Adding an article by hand: an ingredient already approved keeps its wording and quantity.
export const addGroceryProduct = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      listId: z.string().min(1),
      title: z.string().min(1).max(160),
      store: z.string().max(60).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { user } = context;
    const db = context.getBase44().asServiceRole;
    const list = await db.entities.List.get(data.listId).catch(() => null);
    if (!list || !(list.members ?? []).includes(user.id)) return { error: "Cette liste n'existe plus." };

    const title = clean(data.title);
    const parsed = splitGroceryTitle(title);
    const format = matchFormat(await myFormats(db, user.id), title, parsed.name);

    const created = await db.entities.Task.create({
      title,
      completed: false,
      list_id: list.id,
      store: (data.store ?? "").trim(),
      members: list.members ?? [user.id],
      assignee_id: "",
      assignee_name: "",
      notes: "",
      links: [],
      images: [],
      ...(format
        ? { verified: true, ingredient: format.ingredient, quantity: format.quantity || parsed.quantity }
        : {}),
    });

    return { task: created };
  });

// A product written or picked in a grocery list takes the approved format of its
// ingredient straight away: it shows confirmed, with its saved wording and quantity.
export const applyApprovedFormat = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ taskIds: z.array(z.string().min(1)).min(1).max(50) }))
  .handler(async ({ data, context }) => {
    const { user } = context;
    const db = context.getBase44().asServiceRole;

    const tasks = rowsOf(await db.entities.Task.filter({ id: { $in: data.taskIds }, members: user.id }));
    if (tasks.length === 0) return { applied: 0 };

    const rows = await myFormats(db, user.id);
    if (rows.length === 0) return { applied: 0 };

    const lists = {};
    const patches = [];
    for (const task of tasks) {
      if (task.verified) continue;
      const title = clean(task.title);
      if (!title) continue;

      if (lists[task.list_id] === undefined) {
        lists[task.list_id] = await db.entities.List.get(task.list_id).catch(() => null);
      }
      if (lists[task.list_id]?.kind !== "grocery") continue;

      const parsed = splitGroceryTitle(title);
      const format = matchFormat(rows, title, parsed.name);
      if (!format) continue;
      patches.push({
        id: task.id,
        verified: true,
        ingredient: format.ingredient,
        quantity: format.quantity || parsed.quantity,
      });
    }

    if (patches.length > 0) await db.entities.Task.bulkUpdate(patches);
    return { applied: patches.length };
  });

// An approved format can be dropped on its own, without touching the grocery list.
export const removeApprovedIngredient = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const { user } = context;
    const db = context.getBase44().asServiceRole;
    const format = await db.entities.IngredientFormat.get(data.id).catch(() => null);
    if (!format || !(format.members ?? []).includes(user.id)) return { error: "Cet ingrédient n'existe plus." };

    await db.entities.IngredientFormat.delete(format.id);
    return { ok: true };
  });

// The section of the store an approved ingredient belongs to.
export const setIngredientCategory = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1), category: z.string().max(60) }))
  .handler(async ({ data, context }) => {
    const { user } = context;
    const db = context.getBase44().asServiceRole;
    const format = await db.entities.IngredientFormat.get(data.id).catch(() => null);
    if (!format || !(format.members ?? []).includes(user.id)) return { error: "Cet ingrédient n'existe plus." };

    await db.entities.IngredientFormat.update(format.id, { category: data.category });
    return { ok: true, category: data.category };
  });

// The ingredients confirmed in the grocery list, as kept for the next transfers.
export const getApprovedIngredients = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44().asServiceRole;
    const rows = rowsOf(await db.entities.IngredientFormat.filter({ members: context.user.id }, { limit: 500 }));

    const ingredients = rows
      .map((row) => ({
        id: row.id,
        ingredient: row.ingredient || "",
        quantity: row.quantity || "",
        category: row.category || "",
      }))
      .filter((row) => row.ingredient)
      .sort((a, b) => a.ingredient.localeCompare(b.ingredient, "fr"));

    return { ingredients };
  });