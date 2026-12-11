// A page opened on the server must stay on the public internet: no internal or
// link-local address, no bare host name, and no redirect leading somewhere else.
const BLOCKED_HOST = /(^|\.)(localhost|local|internal|intranet|lan|home|corp|test|invalid|metadata)$/i;

function isPrivateAddress(host) {
  const v4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) {
    const a = Number(v4[1]);
    const b = Number(v4[2]);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      a >= 224 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    );
  }
  if (host.includes(":")) {
    const v6 = host.replace(/^\[|\]$/g, "");
    return v6 === "::" || v6 === "::1" || /^(fc|fd|fe80|ff)/i.test(v6) || v6.startsWith("::ffff:");
  }
  return false;
}

export function publicHttpUrl(value) {
  const raw = String(value ?? "").trim();
  const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  let url;
  try {
    url = new URL(candidate);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  if (url.port && url.port !== "80" && url.port !== "443") return null;

  const host = url.hostname.toLowerCase();
  if (!host || host === "localhost" || BLOCKED_HOST.test(host)) return null;
  // A name without a dot resolves inside the network, never on the internet.
  if (!host.includes(".") && !host.startsWith("[")) return null;
  if (isPrivateAddress(host)) return null;
  return url;
}

const MAX_HOPS = 3;
const TIMEOUT_MS = 15000;

// Reads a public page, checking every redirect hop before following it.
export async function fetchPublicPage(value) {
  let url = publicHttpUrl(value);
  if (!url) return null;

  try {
    for (let hop = 0; hop <= MAX_HOPS; hop += 1) {
      const response = await fetch(url.href, {
        redirect: "manual",
        headers: { "user-agent": "Mozilla/5.0 (compatible; Toitetmoi/1.0)" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        const next = location ? publicHttpUrl(new URL(location, url).href) : null;
        if (!next) return null;
        url = next;
        continue;
      }
      if (!response.ok) return null;
      return { url: url.href, html: await response.text() };
    }
  } catch {
    return null;
  }
  return null;
}