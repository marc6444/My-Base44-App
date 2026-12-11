import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { cleanIngredientName, normalizeIngredient } from "@/lib/grocery";
import { fetchPublicPage } from "@/lib/safe-url.server";

const UNTITLED = "Sans titre";

function rowsOf(result) {
  return Array.isArray(result) ? result : result?.items ?? [];
}

function recipeOf(row) {
  return {
    id: row.id,
    title: row.title || UNTITLED,
    ingredients: row.ingredients ?? [],
    sourceUrl: row.source_url || "",
  };
}

// One grocery list per chain, each created the first time and then reused.
export const addToGrocery = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      items: z
        .array(
          z.object({
            name: z.string().min(1).max(160),
            quantity: z.string().max(40).optional(),
            store: z.string().max(60).optional(),
          }),
        )
        .min(1)
        .max(60),
    }),
  )
  .handler(async ({ data, context }) => {
    const { user } = context;
    const db = context.getBase44().asServiceRole;
    const title = "Épicerie";

    // One single grocery list; the supermarket of each item becomes its section.
    const existing = rowsOf(
      await db.entities.List.filter({ members: user.id, kind: "grocery" }, { limit: 1 }),
    )[0];
    const list =
      existing ??
      (await db.entities.List.create({
        title,
        kind: "grocery",
        owner_id: user.id,
        members: [user.id],
        shared: false,
        pair_key: user.id,
      }));

    const members = list.members?.length ? list.members : [user.id];

    // A format confirmed once is reused: the ingredient keeps the same wording.
    const formats = rowsOf(await db.entities.IngredientFormat.filter({ members: user.id }, { limit: 500 }));
    const bySource = new Map();
    const byKey = new Map();
    for (const format of formats) {
      if (format.source) bySource.set(format.source, format);
      if (format.key) byKey.set(format.key, format);
    }

    // The format learned in the grocery list is replayed on the new ingredients.
    const me = await db.entities.User.get(user.id).catch(() => null);
    const learned = !!me?.grocery_ignore_parenthetical;

    await db.entities.Task.bulkCreate(
      data.items.map((item) => {
        const given = String(item.name).trim();
        const cleaned = learned ? cleanIngredientName(given) : "";
        const name = cleaned || given;
        const quantity = String(item.quantity ?? "").trim();
        const raw = quantity ? `${quantity} - ${name}` : name;
        const format = bySource.get(normalizeIngredient(raw)) ?? byKey.get(normalizeIngredient(name));
        // The validated wording of the ingredient is reused; the quantity stays the recipe's.
        const title = format ? (quantity ? `${quantity} - ${format.ingredient}` : format.ingredient) : raw;

        return {
          // Quantity, then a dash, then the ingredient alone: "1 gousse - ail".
          title,
          completed: false,
          list_id: list.id,
          store: (item.store ?? "").trim(),
          members,
          assignee_id: user.id,
          assignee_name: user.full_name || "",
          // An approved ingredient arrives already confirmed, with the green check.
          ...(format
            ? { verified: true, ingredient: format.ingredient, quantity: quantity || format.quantity }
            : {}),
        };
      }),
    );

    return { ok: true, listId: list.id, title: list.title || title };
  });

export const importRecipe = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ url: z.string().min(4).max(600) }))
  .handler(async ({ data, context }) => {
    // Only a public http(s) page is opened, and the text is bounded before it reaches the model.
    const page = await fetchPublicPage(data.url);
    if (!page) return { error: "Ce lien n'est pas valide ou la page n'a pas pu être ouverte." };

    const text = page.html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/\s+/g, " ")
      .slice(0, 14000);
    const target = page.url;

    const base44 = context.getBase44();
    const extracted = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt:
        "Voici le texte d'une page de recette. Extrais le nom de la recette et sa liste d'ingrédients.\n" +
        "- title : le nom de la recette, sans fioritures.\n" +
        "- ingredients : un ingrédient par ligne, avec sa quantité, en français si la page est en français.\n" +
        "Si la page ne contient pas de recette, renvoie une liste d'ingrédients vide.\n\n" +
        `Texte de la page :\n${text}`,
      response_json_schema: {
        type: "object",
        properties: {
          title: { type: "string" },
          ingredients: { type: "array", items: { type: "string" } },
        },
        required: ["title", "ingredients"],
      },
    });

    const ingredients = (Array.isArray(extracted?.ingredients) ? extracted.ingredients : [])
      .map((line) => String(line).trim())
      .filter(Boolean)
      .slice(0, 80);
    if (ingredients.length === 0) return { error: "Aucun ingrédient n'a été trouvé sur cette page." };

    const title = String(extracted?.title ?? "").trim().slice(0, 120) || new URL(target).hostname;
    const created = await base44.asServiceRole.entities.Recipe.create({
      title,
      ingredients,
      source_url: target,
      owner_id: context.user.id,
    });
    return { recipe: recipeOf(created) };
  });