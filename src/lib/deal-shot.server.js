import { Stagehand } from "@browserbasehq/stagehand";

const text = (value) => String(value ?? "").trim();
const COLS = 6;
const ROWS = 8;
const LETTERS = "ABCDEFGHIJ";
// A flyer page is a picture, not a paragraph: only real page images qualify.
const MIN_IMAGE_AREA = 20000;

// ---- Runs inside the page ----

// The price as text in the page itself (flyer pages that list their prices).
function findPriceRect({ digits }) {
  if (!digits || digits.length < 2) return null;
  const norm = (value) => (value || "").replace(/\s+/g, " ").trim();
  const pattern = new RegExp(
    digits.length > 2
      ? `${digits.slice(0, -2)}[\\s.,]?${digits.slice(-2)}`
      : digits,
  );

  const matches = [];
  for (const element of document.querySelectorAll("body *")) {
    if (element.children.length > 3) continue;
    const content = norm(element.textContent);
    if (!content || content.length > 120) continue;
    if (!pattern.test(content)) continue;
    const rect = element.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) continue;
    matches.push({ area: rect.width * rect.height, rect });
  }
  if (matches.length === 0) return null;

  matches.sort((a, b) => a.area - b.area);
  let { rect } = matches[0];
  // A bare number needs its neighbours to stay readable.
  if (rect.width < 90 || rect.height < 28) {
    const parent = matches[0].rect;
    rect = { x: parent.x - 40, y: parent.y - 24, width: parent.width + 80, height: parent.height + 48 };
  }
  window.scrollTo(0, Math.max(0, rect.y + window.scrollY - 120));
  return { x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height) };
}

// The flyer pages present on the page, biggest first.
function collectFlyerImages() {
  const seen = new Set();
  const found = [];
  for (const image of document.images) {
    const src = image.currentSrc || image.src || "";
    if (!src || seen.has(src)) continue;
    const rect = image.getBoundingClientRect();
    if (rect.width * rect.height < 20000) continue;
    seen.add(src);
    found.push({ src, area: Math.round(rect.width * rect.height) });
  }
  return found.sort((a, b) => b.area - a.area).slice(0, 3);
}

// Shows the whole picture at a readable size under a labelled grid.
function fitWithGrid({ cols, rows, letters }) {
  const image = document.images[0];
  if (!image) return null;
  const width = image.naturalWidth;
  const height = image.naturalHeight;
  if (!width || !height) return null;

  document.body.style.margin = "0";
  document.body.style.overflow = "hidden";
  document.body.style.background = "#ffffff";
  const scale = Math.min(window.innerWidth / width, window.innerHeight / height);
  const shownWidth = Math.round(width * scale);
  const shownHeight = Math.round(height * scale);
  image.style.cssText = `position:absolute;left:0;top:0;width:${shownWidth}px;height:${shownHeight}px;max-width:none;max-height:none;`;

  const grid = document.createElement("div");
  grid.id = "price-grid";
  grid.style.cssText = `position:absolute;left:0;top:0;width:${shownWidth}px;height:${shownHeight}px;pointer-events:none;`;
  let html = "";
  for (let column = 0; column < cols; column += 1) {
    for (let row = 0; row < rows; row += 1) {
      const left = Math.round((column * shownWidth) / cols);
      const top = Math.round((row * shownHeight) / rows);
      const cellWidth = Math.round(((column + 1) * shownWidth) / cols) - left;
      const cellHeight = Math.round(((row + 1) * shownHeight) / rows) - top;
      html += `<div style="position:absolute;left:${left}px;top:${top}px;width:${cellWidth}px;height:${cellHeight}px;border:1px solid rgba(220,0,0,0.55);box-sizing:border-box">
        <span style="position:absolute;left:2px;top:1px;font:bold 13px Arial;color:#fff;background:rgba(200,0,0,0.85);padding:0 3px;border-radius:2px">${letters[column]}${row + 1}</span>
      </div>`;
    }
  }
  grid.innerHTML = html;
  document.body.appendChild(grid);
  return { width, height, viewportWidth: window.innerWidth, viewportHeight: window.innerHeight };
}

// Brings one region of the picture to the top-left, as large as the viewport allows.
function zoomToRegion({ x, y, width, height, scale }) {
  const grid = document.getElementById("price-grid");
  if (grid) grid.remove();
  const image = document.images[0];
  if (!image) return;
  image.style.cssText = `position:absolute;left:${Math.round(-x * scale)}px;top:${Math.round(-y * scale)}px;width:${Math.round(width * scale)}px;height:${Math.round(height * scale)}px;max-width:none;max-height:none;`;
}

export async function capturePriceShot(base44, { url, price, product }) {
  const session = await base44.asServiceRole.browser.getSession();
  let stagehand;
  try {
    const { baseURL, token, headers } = base44.asServiceRole.aiGateway.connection();
    stagehand = new Stagehand({
      env: "LOCAL",
      localBrowserLaunchOptions: { cdpUrl: session.connectionUrl },
      model: { modelName: "openai/gpt_6_luna", apiKey: token, baseURL, headers, openaiEndpointFormat: "chat" },
      disablePino: true,
    });
    await stagehand.init();

    const page = stagehand.context.pages()[0];
    const upload = async (buffer, name) => {
      const file = new File([buffer], name, { type: "image/png" });
      const { file_uri } = await base44.asServiceRole.integrations.Core.UploadPrivateFile({ file });
      return file_uri || null;
    };

    await page.goto(url, { waitUntil: "domcontentloaded", timeoutMs: 30000 }).catch(() => {});
    await page.waitForTimeout(3500);

    // 1. Flyers that write their prices as text: crop the price itself.
    const rect = await page.evaluate(findPriceRect, { digits: text(price).replace(/\D/g, "") });
    if (rect && rect.width > 30 && rect.height > 20) {
      await page.waitForTimeout(700);
      const png = await page
        .screenshot({
          type: "png",
          clip: {
            x: Math.max(0, rect.x - 14),
            y: Math.max(0, rect.y - 10),
            width: rect.width + 28,
            height: rect.height + 20,
          },
        })
        .catch(() => null);
      const fileUri = png ? await upload(png, "prix.png") : null;
      if (fileUri) return { fileUri, exact: true };
    }

    // 2. Flyers drawn as pictures: locate the price in the page image, then crop it.
    const images = await page.evaluate(collectFlyerImages, {});
    const sources = (images || [])
      .filter((entry) => entry.area >= MIN_IMAGE_AREA)
      .map((entry) => entry.src.replace(/-\d{2,4}x\d{2,4}(\.\w+)$/, "$1"));

    let fallback = null;
    for (const src of sources.slice(0, 2)) {
      await page.goto(src, { waitUntil: "load", timeoutMs: 30000 }).catch(() => {});
      await page.waitForTimeout(2500);

      const size = await page.evaluate(fitWithGrid, { cols: COLS, rows: ROWS, letters: LETTERS });
      if (!size) continue;
      await page.waitForTimeout(600);

      const whole = await page.screenshot({ type: "png" }).catch(() => null);
      if (!whole) continue;
      const wholeUri = await upload(whole, "circulaire.png");
      if (!fallback) fallback = wholeUri;

      const answer = await base44.asServiceRole.integrations.Core.InvokeLLM({
        prompt: `Cette image est une page de circulaire d'épicerie recouverte d'une grille : colonnes A à ${LETTERS[COLS - 1]} de gauche à droite, lignes 1 à ${ROWS} de haut en bas. Chaque cellule porte son nom en rouge dans son coin supérieur gauche.

${product ? `Le produit cherché est « ${product} ». ` : ""}Dans quelle cellule se trouve l'étiquette du prix « ${text(price)} » ?

Réponds avec la colonne (une lettre de A à ${LETTERS[COLS - 1]}) et la ligne (un nombre de 1 à ${ROWS}). Si ce prix n'est pas visible, renvoie found=false.`,
        file_urls: [wholeUri],
        response_json_schema: {
          type: "object",
          properties: {
            found: { type: "boolean" },
            column: { type: "string" },
            row: { type: "number" },
          },
          required: ["found"],
        },
      });

      const column = LETTERS.indexOf(String(answer?.column || "").toUpperCase().slice(0, 1));
      const row = Number(answer?.row) - 1;
      if (!answer?.found || column < 0 || column >= COLS || row < 0 || row >= ROWS) continue;

      // The label often straddles a grid line: keep a margin so the price stays whole.
      const cellWidth = Math.round(size.width / COLS);
      const cellHeight = Math.round(size.height / ROWS);
      const padX = Math.round(cellWidth * 0.14);
      const padY = Math.round(cellHeight * 0.14);
      const x = Math.max(0, Math.round((column * size.width) / COLS) - padX);
      const y = Math.max(0, Math.round((row * size.height) / ROWS) - padY);
      const width = Math.min(size.width - x, cellWidth + padX * 2);
      const height = Math.min(size.height - y, cellHeight + padY * 2);

      // A region larger than the viewport would be cut by the capture: keep it inside.
      const scale = Math.min(1, size.viewportWidth / width, size.viewportHeight / height);
      await page.evaluate(zoomToRegion, { x, y, width: size.width, height: size.height, scale });
      await page.waitForTimeout(500);
      const png = await page
        .screenshot({
          type: "png",
          clip: { x: 0, y: 0, width: Math.round(width * scale), height: Math.round(height * scale) },
        })
        .catch(() => null);
      const fileUri = png ? await upload(png, "prix.png") : null;
      if (fileUri) return { fileUri, exact: true };
    }

    // The price itself was not located: the flyer page stays readable as it is.
    if (fallback) return { fileUri: fallback, exact: false };
    return null;
  } finally {
    await stagehand?.close().catch(() => {});
    await session.end();
  }
}