// Source badges/pills apply alpha via hex string concatenation (e.g. `${color}1a`),
// which only produces valid CSS for 6-digit hex — hsl()/rgb() strings silently fail.
export function hslToHex(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (n) => Math.round(255 * f(n)).toString(16).padStart(2, "0");
  return `#${toHex(0)}${toHex(8)}${toHex(4)}`;
}

export const strip = (html = "") =>
  html.replace(/<[^>]*>/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&nbsp;/g, " ")
      .replace(/&#39;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&mdash;/gi, "—")
      .replace(/&ndash;/gi, "–")
      .replace(/&hellip;/gi, "…")
      .replace(/&rsquo;/gi, "’")
      .replace(/&lsquo;/gi, "‘")
      .replace(/&rdquo;/gi, "”")
      .replace(/&ldquo;/gi, "“")
      .replace(/&#8212;/g, "—")
      .replace(/&#8211;/g, "–")
      .replace(/&#8230;/g, "…")
      .replace(/&#8216;/g, "‘")
      .replace(/&#8217;/g, "’")
      .replace(/&#8220;/g, "“")
      .replace(/&#8221;/g, "”")
      .replace(/\s+/g, " ")
      .trim();

export const isEnglish = (text = "") => {
  if (!text) return true;
  // Definitive non-Latin scripts: Cyrillic, Arabic, Devanagari, CJK, Kana, Hangul, Thai, Hebrew
  if (/[Ѐ-ӿ؀-ۿऀ-ॿ一-鿿぀-ヿ가-힯฀-๿א-ת]/.test(text)) return false;
  // High diacritic density → likely non-English European language
  const letters = (text.match(/[a-zA-ZÀ-ÿŒœ]/g) || []).length;
  if (letters === 0) return true;
  const diacritics = (text.match(/[À-ÿŒœ]/g) || []).length;
  return diacritics / letters <= 0.12;
};

export const ago = (d) => {
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60)    return "just now";
  if (s < 3600)  return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

export const DAY_MS = 86_400_000;
export const ALL_SOURCES_WINDOW_DAYS = 14;
export const SINGLE_SOURCE_WINDOW_DAYS = 30;

export function isWithinWindow(pubDate, activeSrc) {
  const days = activeSrc ? SINGLE_SOURCE_WINDOW_DAYS : ALL_SOURCES_WINDOW_DAYS;
  const t = new Date(pubDate).getTime();
  if (Number.isNaN(t)) return true; // fail-open on unparsable dates
  return t >= Date.now() - days * DAY_MS;
}

export const getDomain = (url) => {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return null; }
};

const PAYWALL_DOMAINS = ["bloomberg.com"];
const isPaywalled = (a) => PAYWALL_DOMAINS.some(d => (a.link || "").includes(d));

// The one definition of "unread and worth showing". Lists, unread counts,
// shuffle and the digest all use it, so they can't disagree.
export function isArticleVisible(article, { dismissed, blocked, activeSrc }) {
  if (dismissed.has(article.id)) return false;
  if (blocked.has(getDomain(article.link))) return false;
  if (isPaywalled(article)) return false;
  if (!isEnglish(article.title + " " + (article.excerpt || ""))) return false;
  if (activeSrc && article.sourceId !== activeSrc) return false;
  return isWithinWindow(article.pubDate, activeSrc);
}

export function shuffleArray(items) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function declusterBySource(items, { maxRun = 2, sourceKey = "sourceId" } = {}) {
  if (items.length <= maxRun) return items;
  const queues = new Map();
  items.forEach((item, i) => {
    const key = item[sourceKey];
    if (!queues.has(key)) queues.set(key, []);
    queues.get(key).push({ item, i });
  });
  const result = [];
  let lastKey = null, runLength = 0, remaining = items.length;
  while (remaining > 0) {
    let bestKey = null, bestIndex = Infinity;
    for (const [key, q] of queues) {
      if (q.length === 0) continue;
      if (key === lastKey && runLength >= maxRun) continue;
      if (q[0].i < bestIndex) { bestIndex = q[0].i; bestKey = key; }
    }
    if (bestKey === null) {
      for (const [key, q] of queues) {
        if (q.length && q[0].i < bestIndex) { bestIndex = q[0].i; bestKey = key; }
      }
    }
    const { item } = queues.get(bestKey).shift();
    result.push(item);
    remaining--;
    if (bestKey === lastKey) runLength++; else { lastKey = bestKey; runLength = 1; }
  }
  return result;
}

// Applies shuffle snapshot if present, else chronological+decluttered default.
// Re-decluttering on top of the snapshot self-heals if a dismiss/refresh broke
// the max-run rule, and folds in any items missing from the snapshot.
export function orderArticles(filteredList, { shuffledIds } = {}) {
  if (!shuffledIds) return declusterBySource(filteredList);
  const byId = new Map(filteredList.map(a => [a.id, a]));
  const known = shuffledIds.map(id => byId.get(id)).filter(Boolean);
  const knownSet = new Set(shuffledIds);
  const extra = filteredList.filter(a => !knownSet.has(a.id));
  return declusterBySource([...known, ...extra]);
}

export const OBSIDIAN_SHORTCUT_NAME = "Clip to Obsidian";

// Matches the vault's "Reading List Template.md" frontmatter shape exactly:
// title/url/status/clipped/tags, illegal filename chars stripped for the
// derived .md filename. "clipped" is the clip date (today), not pubDate.
function sanitizeObsidianFilename(title) {
  return (title || "Untitled")
    .replace(/[\\/:*?"<>|]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
}

export function buildObsidianClipUrl(article, shortcutName = OBSIDIAN_SHORTCUT_NAME) {
  const filename = sanitizeObsidianFilename(article.title);
  const clipped = new Date().toISOString().slice(0, 10);
  const frontmatter = [
    "---",
    `title: "${(article.title || "").replace(/"/g, '\\"')}"`,
    `url: "${article.link || ""}"`,
    "status: unread",
    `clipped: "${clipped}"`,
    "tags:",
    "  - reading-list",
    "---",
    "",
    article.content || article.excerpt || "",
  ].join("\n");
  // First line is the derived filename (sanitized, no quotes/YAML), the
  // Shortcut splits it off before writing the rest as the note's contents.
  const payload = [filename, frontmatter].join("\n");
  // URLSearchParams encodes spaces as "+" (form-encoding), but shortcuts://
  // expects standard percent-encoding (%20) — encode manually to avoid that.
  const params = { name: shortcutName, input: "text", text: payload };
  const query = Object.entries(params).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&");
  return `shortcuts://run-shortcut?${query}`;
}
