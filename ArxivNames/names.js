const sites = new Set(["arxiv.org", "www.arxiv.org", "export.arxiv.org"]);
const pattern = /^\/(pdf|abs|html)\/(\d{4}\.\d{4,5}|[a-z][a-z.\-]*\/\d{7})(v[1-9]\d*)?(\.pdf)?\/?$/i;

export function paperFromUrl(value) {
  try {
    const url = new URL(value);
    if (!sites.has(url.hostname) || url.port || url.protocol !== "https:") return null;
    const match = pattern.exec(url.pathname);
    if (!match) return null;
    const [, kind, number, version = "", suffix] = match;
    if (suffix && kind !== "pdf") return null;
    return {kind, id: number + version};
  } catch {
    return null;
  }
}

export function pdfFromItem(item) {
  const p = paperFromUrl(item.finalUrl || item.url);
  if (p?.kind !== "pdf") return null;
  const mime = (item.mime || "").split(";")[0].toLowerCase();
  if (mime && !["application/pdf", "application/octet-stream", "application/x-pdf"].includes(mime)) return null;
  return p;
}

function unescapeHtml(str) {
  const entities = {amp:"&", quot:'"', apos:"'", lt:"<", gt:">", nbsp:" ", ndash:"–", mdash:"—", colon:":"};
  return str.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (all, key) => {
    if (key[0] !== "#") return entities[key.toLowerCase()] ?? " ";
    const n = /^#x/i.test(key) ? parseInt(key.slice(2), 16) : Number(key.slice(1));
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : " ";
  }).replace(/\s+/g, " ").trim();
}

// Service workers have no DOMParser. Only read the citation metadata in the head.
export function metadata(html) {
  const head = html.split(/<\/head\s*>/i, 1)[0];
  const meta = Object.create(null);
  for (const tag of head.matchAll(/<meta\s+(?:"[^"]*"|'[^']*'|[^'">])*>/gi)) {
    const attrs = Object.create(null);
    for (const [, key, double, single] of tag[0].matchAll(/\s([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
      attrs[key.toLowerCase()] = double ?? single;
    }
    const key = attrs.name || attrs.property;
    if (key && attrs.content) (meta[key] ??= []).push(unescapeHtml(attrs.content));
  }
  const fallback = head.match(/<title[^>]*>\s*\[[^\]]+\]\s*([^<]+)<\/title>/i);
  const title = meta.citation_title?.[0] || meta["og:title"]?.[0] || unescapeHtml(fallback?.[1] || "");
  const authors = (meta.citation_author || []).map(a => a.replace(/^([^,]+),\s*(.+)$/, "$2 $1").trim()).filter(a => /\p{L}/u.test(a));
  return {title, authors, abstract: meta.citation_abstract?.[0] || meta["og:description"]?.[0] || "",
    institutions:meta.citation_author_institution || []};
}

export const readTitle = html => metadata(html).title;

const fillers = new Set("a an the and or with in on of for from to by at via towards toward using is are as how can we do does this that its our new".split(" "));
const words = text => text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:[.\-][\p{L}\p{N}][\p{L}\p{N}\p{M}]*)*/gu) || [];

function compact(title) {
  const [main, ...rest] = title.split(/[:：]|\s+[—–-]\s+/);
  const prefix = words(main);
  if (rest.length && prefix.length && prefix.length <= 3) {
    const key = words(rest.join(" ")).find(w => !fillers.has(w) && !prefix.includes(w));
    if (key) return [...prefix, key];
  }
  const all = words(title);
  if (all.length <= 7) return all;
  const keys = all.filter(w => !fillers.has(w));
  return (keys.length >= 3 ? keys : all).slice(0, 7);
}

export function filename(title, id, {style = "short", includeId = false} = {}) {
  const clean = title.normalize("NFKC").toLowerCase().replace(/[’']/g, "");
  const tokens = style === "full" ? words(clean) : compact(clean);
  const limit = style === "full" ? 175 : 85;
  const bytes = new TextEncoder();
  let stem = "";
  for (const token of tokens) {
    const next = stem ? stem + "-" + token : token;
    if (bytes.encode(next).length > limit) {
      if (!stem) {
        for (const char of token) {
          if (bytes.encode(stem + char).length > limit) break;
          stem += char;
        }
      }
      break;
    }
    stem = next;
  }
  stem = stem.replace(/[.-]+$/, "");
  if (!stem) return null;
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(stem)) stem = "paper-" + stem;
  return stem + (includeId ? "-" + id.replace("/", "-") : "") + ".pdf";
}
