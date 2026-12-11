import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { AVATAR_COLOR_IDS } from "@/lib/avatars";
import { HABITUAL_LISTS } from "@/lib/habituals";
import { calendarToken, listCalendars, reconcile } from "@/lib/calendar.server";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const DEFAULT_LIST_TITLE = "Ma semaine";
const UNTITLED = "Sans titre";

function newInviteCode() {
  // Ten characters from a 32-letter alphabet: guessing a live code is out of reach.
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

const JOIN_WINDOW_MS = 10 * 60 * 1000;
const JOIN_FAILURE_LIMIT = 8;

function rowsOf(result) {
  return Array.isArray(result) ? result : result?.items ?? [];
}

// The Google connection belongs to the app owner, so only the owner (admin) may
// read its calendars or write events into them. Anyone else must not see it.
const ownsCalendar = (user) => user?.role === "admin";

const myConnections = (db, userId) =>
  db.entities.Connection.filter({
    $or: [{ requester_id: userId }, { partner_id: userId }],
  });

async function normalizeList(db, list, meId) {
  const members = list.members ?? [];
  const patch = {};
  if (!list.owner_id) patch.owner_id = members[0] || meId;
  if (members.length > 1 && !list.shared) patch.shared = true;
  if (Object.keys(patch).length === 0) return list;
  await db.entities.List.update(list.id, patch);
  return { ...list, ...patch };
}

async function memberNames(db, lists, me) {
  const ids = new Set();
  for (const list of lists) for (const id of list.members ?? []) ids.add(id);

  const names = { [me.id]: me.full_name || me.email || "Vous" };
  for (const id of ids) {
    if (names[id]) continue;
    try {
      const user = await db.entities.User.get(id);
      names[id] = user.full_name || user.email || "Quelqu'un";
    } catch {
      names[id] = "Quelqu'un";
    }
  }
  return names;
}

function publicList(list, names, meId) {
  const members = (list.members ?? []).map((id) => ({ id, name: names[id] || "Quelqu'un" }));
  const ownerId = list.owner_id || members[0]?.id || meId;
  return {
    id: list.id,
    title: list.title || UNTITLED,
    shared: !!list.shared || members.length > 1,
    members,
    owner_id: ownerId,
    canManage: ownerId === meId,
    kind: list.kind || "",
    // Only the owner may see (and pass on) the code: sharing stays their decision.
    inviteCode: ownerId === meId ? list.invite_code || null : null,
    memberColors: list.member_colors ?? [],
    storeColors: list.store_colors ?? [],
    sectionOrder: list.section_order ?? [],
    deals: list.deals ?? [],
    dealsAt: list.deals_at || null,
  };
}

async function myLists(db, me) {
  let lists = rowsOf(await db.entities.List.filter({ members: me.id }, { sort: "created_date" }));

  if (lists.length === 0) {
    const created = await db.entities.List.create({
      title: DEFAULT_LIST_TITLE,
      owner_id: me.id,
      members: [me.id],
      shared: false,
    });
    lists = [created];
  }

  const normalized = [];
  for (const list of lists) normalized.push(await normalizeList(db, list, me.id));
  return normalized;
}

export const getLists = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { user } = context;
    const db = context.getBase44().asServiceRole;
    const lists = await myLists(db, user);
    const names = await memberNames(db, lists, user);

    // Open tasks come from the same rows the list shows, so the badges never drift.
    const ids = lists.map((list) => list.id);
    const openTasks = ids.length
      ? rowsOf(await db.entities.Task.filter({ list_id: { $in: ids }, completed: false }, { limit: 500 }))
      : [];
    const openCounts = {};
    for (const task of openTasks) openCounts[task.list_id] = (openCounts[task.list_id] || 0) + 1;

    return {
      me: { id: user.id, name: names[user.id] },
      calendar: user.calendar_id ? { id: user.calendar_id, name: user.calendar_name } : null,
      lists: lists.map((list) => ({ ...publicList(list, names, user.id), openCount: openCounts[list.id] || 0 })),
    };
  });

export const getList = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const { user } = context;
    const db = context.getBase44().asServiceRole;
    const found = await db.entities.List.get(data.id).catch(() => null);
    if (!found || !(found.members ?? []).includes(user.id)) return null;

    const list = await normalizeList(db, found, user.id);
    const names = await memberNames(db, [list], user);
    return { ...publicList(list, names, user.id), viewerId: user.id };
  });

export const createList = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ title: z.string().max(80) }))
  .handler(async ({ data, context }) => {
    const { user } = context;
    const db = context.getBase44().asServiceRole;
    const created = await db.entities.List.create({
      title: data.title.trim() || UNTITLED,
      owner_id: user.id,
      members: [user.id],
      shared: false,
      pair_key: user.id,
    });
    const names = { [user.id]: user.full_name || user.email || "Vous" };
    return publicList(created, names, user.id);
  });

export const renameList = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string(), title: z.string().max(80) }))
  .handler(async ({ data, context }) => {
    const { user } = context;
    const db = context.getBase44().asServiceRole;
    const found = await db.entities.List.get(data.id).catch(() => null);
    if (!found || !(found.members ?? []).includes(user.id)) return { error: "Cette liste n'existe plus." };

    const title = data.title.trim() || UNTITLED;
    await db.entities.List.update(found.id, { title });
    return { ok: true, title };
  });

export const deleteList = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const { user } = context;
    const db = context.getBase44().asServiceRole;
    const found = await db.entities.List.get(data.id).catch(() => null);
    if (!found || !(found.members ?? []).includes(user.id)) return { error: "Cette liste n'existe plus." };

    const ownerId = found.owner_id || (found.members ?? [])[0];
    if (ownerId !== user.id) return { error: "Seul le propriétaire peut supprimer cette liste." };

    await db.entities.Task.deleteMany({ list_id: found.id });
    await db.entities.List.delete(found.id);
    return { ok: true };
  });

// Emptying a list keeps the list itself: products, sections and their colours go away.
export const resetList = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const { user } = context;
    const db = context.getBase44().asServiceRole;
    const found = await db.entities.List.get(data.id).catch(() => null);
    if (!found || !(found.members ?? []).includes(user.id)) return { error: "Cette liste n'existe plus." };

    await db.entities.Task.deleteMany({ list_id: found.id });
    await db.entities.List.update(found.id, { store_colors: [], section_order: [], deals: [], deals_at: "" });
    return { ok: true };
  });

export const shareList = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const { user } = context;
    const db = context.getBase44().asServiceRole;
    const found = await db.entities.List.get(data.id).catch(() => null);
    if (!found || !(found.members ?? []).includes(user.id)) return { error: "Cette liste n'existe plus." };

    const ownerId = found.owner_id || (found.members ?? [])[0];
    if (ownerId !== user.id) return { error: "Seul le propriétaire peut partager cette liste." };

    const code = found.invite_code || newInviteCode();
    await db.entities.List.update(found.id, { shared: true, invite_code: code });
    return { code };
  });

export const joinList = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ code: z.string().min(1).max(20) }))
  .handler(async ({ data, context }) => {
    const { user } = context;
    const db = context.getBase44().asServiceRole;
    const code = data.code.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (code.length < 4) return { error: "Entrez le code qu'on vous a envoyé." };

    // Wrong codes are counted per person: a few per window, then a pause.
    const me = await db.entities.User.get(user.id).catch(() => null);
    const windowStart = me?.join_attempt_window ? new Date(me.join_attempt_window).getTime() : 0;
    const inWindow = windowStart > 0 && Date.now() - windowStart < JOIN_WINDOW_MS;
    const failures = inWindow ? me.join_attempt_count ?? 0 : 0;
    if (failures >= JOIN_FAILURE_LIMIT) {
      return { error: "Trop de codes essayés. Réessayez dans quelques minutes." };
    }

    const matches = rowsOf(await db.entities.List.filter({ invite_code: code, shared: true }));
    const found = matches[0];
    if (!found) {
      await db.entities.User.update(user.id, {
        join_attempt_count: failures + 1,
        join_attempt_window: new Date(inWindow ? windowStart : Date.now()).toISOString(),
      });
      return { error: "Ce code ne correspond à aucune liste partagée." };
    }

    const members = found.members ?? [];
    if (members.includes(user.id)) return { error: "Vous avez déjà cette liste.", listId: found.id };

    const nextMembers = [...members, user.id];
    await db.entities.List.update(found.id, { members: nextMembers, shared: true });

    // Whoever has the list can also edit its tasks.
    const tasks = rowsOf(await db.entities.Task.filter({ list_id: found.id }));
    if (tasks.length > 0) {
      await db.entities.Task.bulkUpdate(tasks.map((task) => ({ id: task.id, members: nextMembers })));
    }

    return { ok: true, listId: found.id };
  });

export const removeMember = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string(), userId: z.string() }))
  .handler(async ({ data, context }) => {
    const { user } = context;
    const db = context.getBase44().asServiceRole;
    const found = await db.entities.List.get(data.id).catch(() => null);
    if (!found || !(found.members ?? []).includes(user.id)) return { error: "Cette liste n'existe plus." };

    const ownerId = found.owner_id || (found.members ?? [])[0];
    if (ownerId !== user.id) return { error: "Seul le propriétaire peut retirer un collaborateur." };
    if (data.userId === user.id) return { error: "Vous ne pouvez pas vous retirer vous-même." };
    if (!(found.members ?? []).includes(data.userId)) return { error: "Cette personne n'est plus dans la liste." };

    const members = found.members.filter((id) => id !== data.userId);
    const colors = (found.member_colors ?? []).filter((entry) => entry.user_id !== data.userId);
    await db.entities.List.update(found.id, {
      members,
      member_colors: colors,
      shared: members.length > 1,
    });

    // Their tasks stay in the list, back to the unassigned section.
    const tasks = rowsOf(await db.entities.Task.filter({ list_id: found.id }));
    if (tasks.length > 0) {
      await db.entities.Task.bulkUpdate(
        tasks.map((task) => ({
          id: task.id,
          members,
          ...(task.assignee_id === data.userId ? { assignee_id: "", assignee_name: "" } : {}),
        })),
      );
    }

    return { ok: true };
  });

export const setMemberColor = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string(), userId: z.string(), color: z.string().max(20) }))
  .handler(async ({ data, context }) => {
    const { user } = context;
    if (!AVATAR_COLOR_IDS.includes(data.color)) return { error: "Cette couleur n'existe pas." };

    const db = context.getBase44().asServiceRole;
    const found = await db.entities.List.get(data.id).catch(() => null);
    if (!found || !(found.members ?? []).includes(user.id)) return { error: "Cette liste n'existe plus." };
    if (!(found.members ?? []).includes(data.userId)) return { error: "Cette personne n'est pas dans la liste." };

    const colors = (found.member_colors ?? []).filter((entry) => entry.user_id !== data.userId);
    colors.push({ user_id: data.userId, color: data.color });
    await db.entities.List.update(found.id, { member_colors: colors });
    return { ok: true };
  });

export const setStoreColor = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string(), store: z.string().min(1).max(60), color: z.string().max(20) }))
  .handler(async ({ data, context }) => {
    const { user } = context;
    if (!AVATAR_COLOR_IDS.includes(data.color)) return { error: "Cette couleur n'existe pas." };

    const db = context.getBase44().asServiceRole;
    const found = await db.entities.List.get(data.id).catch(() => null);
    if (!found || !(found.members ?? []).includes(user.id)) return { error: "Cette liste n'existe plus." };

    const colors = (found.store_colors ?? []).filter((entry) => entry.store !== data.store);
    colors.push({ store: data.store, color: data.color });
    await db.entities.List.update(found.id, { store_colors: colors });
    return { ok: true };
  });

export const setSectionOrder = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string(), order: z.array(z.string().max(60)).max(20) }))
  .handler(async ({ data, context }) => {
    const { user } = context;
    const db = context.getBase44().asServiceRole;
    const found = await db.entities.List.get(data.id).catch(() => null);
    if (!found || !(found.members ?? []).includes(user.id)) return { error: "Cette liste n'existe plus." };

    await db.entities.List.update(found.id, { section_order: data.order });
    return { ok: true };
  });

// ---------- Listes habituelles ----------

async function myHabituals(db, userId) {
  let rows = rowsOf(await db.entities.HabitualList.filter({ owner_id: userId }, { sort: "created_date" }));
  if (rows.length === 0) {
    // First visit: the starter set becomes the person's own, editable copy.
    await db.entities.HabitualList.bulkCreate(
      HABITUAL_LISTS.map((entry) => ({ title: entry.title, items: entry.items, owner_id: userId })),
    );
    rows = rowsOf(await db.entities.HabitualList.filter({ owner_id: userId }, { sort: "created_date" }));
  }
  return rows.map((row) => ({
    id: row.id,
    title: row.title || "Sans titre",
    items: row.items ?? [],
    withQuantity: !!row.with_quantity,
  }));
}

export const getHabituals = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44().asServiceRole;
    return { lists: await myHabituals(db, context.user.id) };
  });

export const createHabitual = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ title: z.string().max(80) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole;
    const created = await db.entities.HabitualList.create({
      title: data.title.trim() || "Sans titre",
      items: [],
      owner_id: context.user.id,
    });
    return { id: created.id, title: created.title, items: created.items ?? [] };
  });

export const saveHabitual = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string(),
      title: z.string().max(80).optional(),
      items: z.array(z.string().max(160)).max(60).optional(),
      withQuantity: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole;
    const found = await db.entities.HabitualList.get(data.id).catch(() => null);
    if (!found || found.owner_id !== context.user.id) return { error: "Cette liste n'existe plus." };

    const patch = {};
    if (data.title !== undefined) patch.title = data.title.trim() || "Sans titre";
    if (data.items !== undefined) patch.items = data.items;
    if (data.withQuantity !== undefined) patch.with_quantity = data.withQuantity;
    if (Object.keys(patch).length > 0) await db.entities.HabitualList.update(found.id, patch);
    return { ok: true, ...patch };
  });

export const deleteHabitual = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44().asServiceRole;
    const found = await db.entities.HabitualList.get(data.id).catch(() => null);
    if (!found || found.owner_id !== context.user.id) return { error: "Cette liste n'existe plus." };
    await db.entities.HabitualList.delete(found.id);
    return { ok: true };
  });

export const getCalendars = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (!ownsCalendar(context.user)) return { connected: false, calendars: [], restricted: true };
    const token = await calendarToken(context);
    if (!token) return { connected: false, calendars: [] };
    return { connected: true, calendars: await listCalendars(token) };
  });

export const setSpaceCalendar = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ calendarId: z.string().min(1).max(400) }))
  .handler(async ({ data, context }) => {
    const { user } = context;
    if (!ownsCalendar(user)) return { error: "Le calendrier est réservé au propriétaire de l'app." };
    const db = context.getBase44().asServiceRole;
    const rows = rowsOf(await myConnections(db, user.id));
    const active = rows.find((c) => c.status === "active") ?? null;

    // Only a calendar the connected account can actually edit may be attached to this space.
    const token = await calendarToken(context);
    if (!token) return { error: "Google Calendar n'est pas encore connecté." };
    const chosen = (await listCalendars(token)).find((cal) => cal.id === data.calendarId);
    if (!chosen) return { error: "Ce calendrier n'est pas disponible." };

    const patch = { calendar_id: chosen.id, calendar_name: chosen.name };
    if (active) await db.entities.Connection.update(active.id, patch);
    else await db.entities.User.update(user.id, patch);
    return { ok: true };
  });

export const deleteAccount = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const { user } = context;
    const db = context.getBase44().asServiceRole;

    const lists = rowsOf(await db.entities.List.filter({ members: user.id }));

    // Lists this person owns go away with their tasks, photos and links.
    const owned = lists.filter((list) => (list.owner_id || (list.members ?? [])[0]) === user.id);
    for (const list of owned) {
      await db.entities.Task.deleteMany({ list_id: list.id });
      await db.entities.List.delete(list.id);
    }

    // Everything else they wrote, and their membership of other people's lists.
    await db.entities.Task.deleteMany({ created_by_id: user.id });

    for (const list of lists.filter((entry) => !owned.includes(entry))) {
      const members = (list.members ?? []).filter((id) => id !== user.id);
      await db.entities.List.update(list.id, { members });
      const tasks = rowsOf(await db.entities.Task.filter({ list_id: list.id }));
      if (tasks.length > 0) {
        await db.entities.Task.bulkUpdate(tasks.map((task) => ({ id: task.id, members })));
      }
    }

    await db.entities.Connection.deleteMany({
      $or: [{ requester_id: user.id }, { partner_id: user.id }],
    });

    return { ok: true };
  });

export const syncCalendar = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ listId: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const { user } = context;
    if (!ownsCalendar(user)) return { connected: false, synced: 0, removed: 0 };
    const token = await calendarToken(context);
    if (!token) return { connected: false, synced: 0, removed: 0 };

    const db = context.getBase44().asServiceRole;
    const found = await db.entities.List.get(data.listId).catch(() => null);
    if (!found || !(found.members ?? []).includes(user.id)) return { synced: 0, removed: 0 };

    const rows = rowsOf(await myConnections(db, user.id));
    const active = rows.find((c) => c.status === "active") ?? null;
    const calendarId = active?.calendar_id || user.calendar_id;
    if (!calendarId) return { synced: 0, removed: 0 };

    const tasks = rowsOf(await db.entities.Task.filter({ list_id: found.id }));
    return reconcile(token, calendarId, tasks, db, found.id);
  });