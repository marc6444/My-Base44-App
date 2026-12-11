const API = "https://www.googleapis.com/calendar/v3";
const SOURCE = "twogether";

export async function calendarToken(context) {
  try {
    const connection = await context.getBase44().asServiceRole.connectors.getConnection("googlecalendar");
    return connection?.accessToken ?? null;
  } catch {
    return null;
  }
}

async function api(token, url, init = {}) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });
  if (!res.ok) throw new Error(`Google Calendar ${res.status}: ${(await res.text()).slice(0, 160)}`);
  return res.status === 204 ? null : res.json();
}

export async function listCalendars(token) {
  const params = new URLSearchParams({ minAccessRole: "writer", maxResults: "50" });
  const data = await api(token, `${API}/users/me/calendarList?${params}`);
  const items = (data.items ?? []).map((cal) => ({ id: cal.id, name: cal.summary, primary: !!cal.primary }));
  // The calendars shared between the two of you, not your personal one.
  const shared = items.filter((cal) => !cal.primary);
  return shared.length > 0 ? shared : items;
}

function nextDay(dateStr) {
  const date = new Date(`${dateStr}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

function eventBody(task, pairKey) {
  const who = task.assignee_name ? `For ${task.assignee_name}` : "For both of you";
  return {
    summary: task.title || "Untitled task",
    description: `${who} · twogether${task.completed ? " · done" : ""}`,
    start: { date: task.due_date },
    end: { date: nextDay(task.due_date) },
    reminders: { useDefault: false, overrides: [{ method: "popup", minutes: 1440 }] },
    extendedProperties: { private: { source: SOURCE, pairKey, taskId: task.id } },
  };
}

// Creates, updates and removes this pair's task events so the calendar mirrors the list.
// Only events tagged with this pair's key are ever touched.
export async function reconcile(token, calendarId, tasks, db, pairKey) {
  const base = `${API}/calendars/${encodeURIComponent(calendarId)}/events`;
  const params = new URLSearchParams({
    timeMin: new Date(Date.now() - 365 * 864e5).toISOString(),
    timeMax: new Date(Date.now() + 730 * 864e5).toISOString(),
    singleEvents: "true",
    maxResults: "250",
  });
  params.append("privateExtendedProperty", `source=${SOURCE}`);
  params.append("privateExtendedProperty", `pairKey=${pairKey}`);
  const existing = await api(token, `${base}?${params}`);

  const byTask = new Map();
  for (const event of existing.items ?? []) {
    const taskId = event.extendedProperties?.private?.taskId;
    if (taskId) byTask.set(taskId, event);
  }

  // Only deadlines the pair explicitly sent to this calendar are mirrored into it.
  const due = tasks.filter((task) => task.due_date && task.calendar_id === calendarId);
  const keep = new Set(due.map((task) => task.id));
  let synced = 0;
  let removed = 0;

  for (const task of due) {
    const body = eventBody(task, pairKey);
    const found = byTask.get(task.id);
    if (found) {
      await api(token, `${base}/${found.id}`, { method: "PATCH", body: JSON.stringify(body) });
    } else {
      const created = await api(token, base, { method: "POST", body: JSON.stringify(body) });
      await db.entities.Task.update(task.id, { calendar_event_id: created.id });
    }
    synced += 1;
  }

  for (const [taskId, event] of byTask) {
    if (!keep.has(taskId)) {
      await api(token, `${base}/${event.id}`, { method: "DELETE" });
      removed += 1;
    }
  }

  return { synced, removed };
}