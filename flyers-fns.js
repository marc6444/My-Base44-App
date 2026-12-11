import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { capturePriceShot } from "@/lib/deal-shot.server";
import { publicHttpUrl } from "@/lib/safe-url.server";
import { splitGroceryTitle } from "@/lib/grocery";

const DAY = 24 * 60 * 60 * 1000;
const CHUNK = 5;
// Each capture runs a paid browser session: one person cannot go past this in a day.
const DAILY_SHOTS = 20;

const rowsOf = (result) => (Array.isArray(result) ? result : result?.items ?? []);

// Monday → Sunday of the week containing `today` (YYYY-MM-DD).
function weekOf(today) {
  const date = new Date(`${today}T12:00:00Z`);
  const mondayOffset = (date.getUTCDay() + 6) % 7;
  const start = new Date(date.getTime() - mondayOffset * DAY);
  const end = new Date(start.getTime() + 6 * DAY);
  const iso = (value) => value.toISOString().slice(0, 10);
  return { start: iso(start), end: iso(end) };
}

const DEALS_PER_FLYER = 10;

// One focused search per store: a single call covering several stores tends to
// answer for only one or two of them.
const FLYER_SCHEMA = {
  type: "object",
  properties: {
    flyer_name: { type: "string" },
    valid_from: { type: "string" },
    valid_to: { type: "string" },
    url: { type: "string" },
    deals: {
      type: "array",
      items: {
        type: "object",
        properties: {
          item: { type: "string" },
          price: { type: "string" },
        },
        required: ["item", "price"],
      },
    },
  },
  required: ["flyer_name", "url", "deals"],
};

function flyerPrompt(store, today, week) {
  return `Nous sommes le ${today}, au Québec (Canada). La semaine en cours va du ${week.start} au ${week.end}.

Trouve la circulaire de « ${store} » en vigueur cette semaine et lis-la réellement.

Où chercher : d'abord les agrégateurs de circulaires québécois (flipp.com/fr-ca, circulaires.com, ca-flyers.com, saleflyer.net), puis la page « circulaire » ou « flyer » du site officiel du marchand. Prends la circulaire dont les dates couvrent le ${today}. Renvoie le lien direct de la circulaire, pas une page d'accueil.

Renvoie :
- flyer_name : le titre de la circulaire
- valid_from et valid_to : ses dates de validité, format YYYY-MM-DD
- url : son lien https direct
- deals : ${DEALS_PER_FLYER} aubaines réelles de cette circulaire, chacune { "item": "produit avec son format ou sa quantité si affiché", "price": "prix affiché, ex. 3,99 $" }

Règles absolues : recopie uniquement des prix réellement affichés dans la circulaire. N'invente aucun prix, aucune date, aucun lien. Si ce magasin ne publie vraiment aucune circulaire cette semaine, renvoie flyer_name "Aucune circulaire trouvée", url "" et deals []. Réponds uniquement avec le JSON demandé.`;
}

function retryPrompt(store, today, week) {
  return `Nous sommes le ${today}, au Québec (Canada). La semaine va du ${week.start} au ${week.end}.

Deuxième essai : la circulaire de « ${store} » n'a pas été trouvée du premier coup. Cherche autrement :
- ouvre flipp.com/fr-ca et cherche « ${store} »
- ouvre circulaires.com et ca-flyers.com et cherche « ${store} »
- ouvre le site officiel du marchand, page circulaire / flyer / promotions de la semaine
- essaie aussi les orthographes proches et la bannière à laquelle le magasin appartient (Loblaws, Metro, Sobeys, Costco…)

Renvoie flyer_name, valid_from, valid_to, url (le lien https direct de la circulaire) et deals : ${DEALS_PER_FLYER} aubaines réelles { "item", "price" }.

Règles absolues : n'invente aucun prix, aucune date, aucun lien. Si aucune circulaire n'existe vraiment pour ce magasin cette semaine, renvoie flyer_name "Aucune circulaire trouvée", url "" et deals []. Réponds uniquement avec le JSON demandé.`;
}

const text = (value) => String(value ?? "").trim();
const httpUrl = (value) => (/^https?:\/\//i.test(text(value)) ? text(value) : "");

function cleanFlyer(store, answer) {
  const deals = [];
  const seen = new Set();
  for (const deal of Array.isArray(answer?.deals) ? answer.deals : []) {
    const item = text(deal?.item);
    const price = text(deal?.price);
    const key = `${item.toLowerCase()}|${price}`;
    if (!item || !price || seen.has(key)) continue;
    seen.add(key);
    deals.push({ item, price });
    if (deals.length >= DEALS_PER_FLYER) break;
  }

  const url = httpUrl(answer?.url);
  const name = text(answer?.flyer_name);
  return {
    store,
    flyerName: /aucune circulaire/i.test(name) ? "" : name,
    validFrom: text(answer?.valid_from),
    validTo: text(answer?.valid_to),
    url,
    // Without a link, a handful of prices is not a flyer worth showing.
    deals: url ? deals : [],
  };
}

// One focused search per store, a few stores at a time.
async function fetchFlyers(core, stores, today, week) {
  const flyers = [];
  for (let index = 0; index < stores.length; index += CHUNK) {
    const batch = stores.slice(index, index + CHUNK);
    const answers = await Promise.all(
      batch.map((store) =>
        core
          .InvokeLLM({
            prompt: flyerPrompt(store, today, week),
            add_context_from_internet: true,
            model: "gemini_3_flash",
            response_json_schema: FLYER_SCHEMA,
          })
          .catch(() => null),
      ),
    );
    flyers.push(...answers.map((answer, position) => cleanFlyer(batch[position], answer)));
  }
  return flyers.filter((flyer) => flyer.url);
}

export const getFlyers = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      stores: z.array(z.string().min(1).max(80)).min(1).max(20),
      today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    }),
  )
  .handler(async ({ data, context }) => {
    const week = weekOf(data.today);
    const stores = [...new Set(data.stores.map(text).filter(Boolean))];
    const core = context.getBase44().asServiceRole.integrations.Core;

    let failures = 0;
    const search = async (store, prompt) => {
      try {
        return await core.InvokeLLM({
          prompt,
          add_context_from_internet: true,
          model: "gemini_3_flash",
          response_json_schema: FLYER_SCHEMA,
        });
      } catch {
        failures += 1;
        return null;
      }
    };

    // Stores are searched side by side, a few at a time so the provider keeps up.
    const flyers = [];
    for (let index = 0; index < stores.length; index += CHUNK) {
      const batch = stores.slice(index, index + CHUNK);
      const answers = await Promise.all(batch.map((store) => search(store, flyerPrompt(store, data.today, week))));
      const found = answers.map((answer, position) => cleanFlyer(batch[position], answer));

      // A store that came back empty gets one more, different search before giving up.
      const missing = found.map((flyer, position) => (flyer.url ? -1 : position)).filter((position) => position >= 0);
      if (missing.length > 0) {
        const again = await Promise.all(
          missing.map((position) => search(batch[position], retryPrompt(batch[position], data.today, week))),
        );
        missing.forEach((position, order) => {
          const second = cleanFlyer(batch[position], again[order]);
          if (second.url) found[position] = second;
        });
      }

      flyers.push(...found);
    }

    if (failures > 0 && flyers.every((flyer) => !flyer.url)) {
      throw new Error("La recherche des circulaires a échoué.");
    }

    // The search is kept on the account: it is shown again, with its date, next visit.
    const at = new Date().toISOString();
    await context
      .getBase44()
      .asServiceRole.entities.User.update(context.user.id, { flyers_last_search: { at, week, flyers } })
      .catch(() => {});

    return { week, flyers, at };
  });

// The last search this person launched, kept on their account.
export const getLastFlyers = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44().asServiceRole;
    const me = await db.entities.User.get(context.user.id).catch(() => null);
    const saved = me?.flyers_last_search;
    if (!saved || !Array.isArray(saved.flyers)) return null;
    return { at: text(saved.at), week: saved.week ?? null, flyers: saved.flyers };
  });

const DEAL_SCHEMA = {
  type: "object",
  properties: {
    deals: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          store: { type: "string" },
          product: { type: "string" },
          price: { type: "string" },
          flyer_name: { type: "string" },
          url: { type: "string" },
          valid_to: { type: "string" },
        },
        required: ["id", "store", "price"],
      },
    },
  },
  required: ["deals"],
};

function dealsPrompt(items, stores, today, week) {
  const lines = items.map((item) => `- ${item.id} | ${item.title}`).join("\n");
  return `Nous sommes le ${today} et la semaine en cours va du ${week.start} au ${week.end}. Un couple au Québec (Canada) prépare son épicerie.

Produits à acheter (identifiant | produit) :
${lines}

Magasins à comparer : ${stores.join(", ")}.

Cherche sur internet les circulaires en vigueur cette semaine pour ces magasins, puis, pour CHAQUE produit, relève le prix dans CHACUN de ces magasins où tu le trouves réellement. Renvoie une entrée par couple produit + magasin, pas seulement le moins cher :
- id : l'identifiant fourni, recopié tel quel
- store : le magasin, recopié exactement depuis la liste des magasins à comparer
- product : le nom du produit tel qu'il apparaît dans la circulaire
- price : le prix affiché (ex. « 2,99 $ », ou « 4,49 $ / kg » si le prix est au poids)
- flyer_name : le nom de la circulaire
- url : le lien https de la circulaire
- valid_to : dernière date de validité de la circulaire, format YYYY-MM-DD

Donne au plus 6 magasins par produit, du moins cher au plus cher.

Règles absolues : ne devine rien. Si un magasin n'a pas ce produit cette semaine, n'inclus aucune entrée pour lui. N'invente aucun prix, aucun magasin et aucun lien.`;
}

// "Huile d'olive" finds "Huile d'olive Gallo": every word of the ingredient is in the label.
const fold = (value) =>
  String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const label = (value) =>
  fold(value)
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

// The same find written two ways: one title matches the other exactly, or one contains
// the other whole ("huile d'olive" ↔ "huile d'olive Gallo"), on word boundaries.
const corresponds = (a, b) => {
  if (!a || !b) return false;
  if (a === b) return true;
  const whole = (haystack, needle) => ` ${haystack} `.includes(` ${needle} `);
  return whole(a, b) || whole(b, a);
};

const SMALL_WORDS = new Set(["de", "du", "des", "la", "le", "les", "au", "aux", "en", "et", "avec", "sans", "pour"]);

const words = (value) =>
  label(value)
    .split(" ")
    .filter((word) => word.length > 2 && !SMALL_WORDS.has(word))
    .map((word) => word.replace(/s$/, ""));

// The same product under another brand: « huile d'olive » finds « huile Gallo »,
// recognised by the main word both titles share.
const sameProduct = (a, b) => {
  if (corresponds(a, b)) return true;
  const one = new Set(words(a));
  const other = new Set(words(b));
  if (one.size === 0 || other.size === 0) return false;
  let shared = 0;
  for (const word of one) if (other.has(word)) shared += 1;
  return shared >= Math.ceil(Math.min(one.size, other.size) / 2);
};

// The model may answer « Metro Plus » for « Metro » : the entry keeps the app's own name.
function canonicalStore(value, stores) {
  const low = text(value).toLowerCase();
  if (!low) return "";
  return (
    stores.find((store) => store.toLowerCase() === low) ||
    stores.find((store) => low.includes(store.toLowerCase())) ||
    ""
  );
}

export const getBestDeals = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      stores: z.array(z.string().min(1).max(80)).min(1).max(20),
      items: z
        .array(z.object({ id: z.string().min(1).max(120), title: z.string().min(1).max(120) }))
        .min(1)
        .max(60),
      today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      listId: z.string().max(120).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const week = weekOf(data.today);
    // The person's own stores are compared, including the ones they typed by hand
    // (IGA, Maxi…): a store they actually shop at is never left out.
    const stores = [...new Set(data.stores.map(text).filter(Boolean))].slice(0, 20);

    const groups = [];
    for (let index = 0; index < data.items.length; index += 8) {
      groups.push(data.items.slice(index, index + 8));
    }

    const core = context.getBase44().asServiceRole.integrations.Core;
    const answers = await Promise.all(
      groups.map((items) =>
        core.InvokeLLM({
          prompt: dealsPrompt(items, stores, data.today, week),
          add_context_from_internet: true,
          model: "gemini_3_flash",
          response_json_schema: DEAL_SCHEMA,
        }),
      ),
    );

    // The circulaires already searched are read first: the ingredient is matched to every
    // deal of the list, whatever store it was filed under, by exact or partial title. The
    // deal keeps its circulaire link, so the price is shown from the flyer itself.
    const me = await context.getBase44().asServiceRole.entities.User.get(context.user.id).catch(() => null);
    let savedFlyers = Array.isArray(me?.flyers_last_search?.flyers) ? me.flyers_last_search.flyers : [];
    // No circulaire read yet: the stores' circulaires are read now, so the comparison
    // always starts from a real circulaire instead of an empty list.
    if (savedFlyers.length === 0) savedFlyers = await fetchFlyers(core, stores, data.today, week);
    const wanted = data.items.map((item) => ({
      id: item.id,
      name: label(splitGroceryTitle(item.title).name),
    }));

    const byId = new Map();
    for (const flyer of savedFlyers) {
      const store = text(flyer?.store);
      if (!store) continue;
      for (const deal of Array.isArray(flyer?.deals) ? flyer.deals : []) {
        const product = label(deal?.item);
        const price = text(deal?.price);
        if (!product || !price) continue;
        for (const item of wanted) {
          if (!sameProduct(item.name, product)) continue;
          const key = `${item.id}|${store}`;
          if (byId.has(key)) continue;
          byId.set(key, {
            id: item.id,
            store,
            product: text(deal.item),
            price,
            flyerName: text(flyer.flyerName),
            url: httpUrl(flyer.url),
            validTo: text(flyer.validTo),
          });
        }
      }
    }

    // Then the web search completes the stores the circulaires list does not cover.
    const known = new Set(data.items.map((item) => item.id));
    for (const answer of answers) {
      for (const entry of answer?.deals ?? []) {
        const id = text(entry?.id);
        const price = text(entry?.price);
        const store = canonicalStore(entry?.store, stores);
        if (!known.has(id) || !price || !store) continue;
        const key = `${id}|${store}`;
        if (byId.has(key)) continue;
        byId.set(key, {
          id,
          store,
          product: text(entry.product),
          price,
          flyerName: text(entry.flyer_name),
          url: httpUrl(entry.url),
          validTo: text(entry.valid_to),
        });
      }
    }

    const deals = [...byId.values()];

    // The result stays on the list: it is shown again, as is, until a new search is launched.
    if (data.listId) {
      const db = context.getBase44().asServiceRole;
      const target = await db.entities.List.get(data.listId).catch(() => null);
      if (target && (target.members ?? []).includes(context.user.id)) {
        await db.entities.List
          .update(data.listId, { deals, deals_at: new Date().toISOString() })
          .catch(() => {});
      }
    }

    return { deals };
  });

// A screenshot cropped on the price itself, taken only when the deal is opened.
export const getDealShot = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      url: z.string().startsWith("https://").max(600),
      price: z.string().min(1).max(40),
      product: z.string().max(120).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { user } = context;
    const db = context.getBase44().asServiceRole;

    const url = publicHttpUrl(data.url);
    if (!url) return { error: "Ce lien n'est pas valide." };

    // A shot already taken is reused: the same deal never pays twice.
    const key = `${url.href}|${text(data.price)}`;
    const cached = rowsOf(await db.entities.DealShot.filter({ key }, { limit: 1 }))[0];
    if (cached?.file_uri) return { fileUri: cached.file_uri, exact: cached.exact !== false };

    const since = new Date(Date.now() - DAY).toISOString();
    const taken = await db.entities.DealShot.count({ owner_id: user.id, created_date: { $gte: since } });
    if (taken >= DAILY_SHOTS) return { error: "Trop de captures aujourd'hui. Réessayez demain." };

    const shot = await capturePriceShot(context.getBase44(), {
      url: url.href,
      price: data.price,
      product: data.product,
    });
    if (!shot?.fileUri) return { error: "Prix introuvable sur la page." };

    await db.entities.DealShot.create({
      key,
      url: url.href,
      price: text(data.price),
      file_uri: shot.fileUri,
      exact: shot.exact !== false,
      owner_id: user.id,
    });
    return { fileUri: shot.fileUri, exact: shot.exact !== false };
  });