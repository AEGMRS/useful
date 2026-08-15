import { categories, type CategoryId } from "./data/catalog";

const SAVED_KEY = "useful-saved";
const INBOX_KEY = "useful-inbox";
const INBOX_MAX = 50;
const categoryIds = new Set(categories.map((item) => item.id));

export type Proposal = {
  id: string;
  name: string;
  url: string;
  domain: string;
  category: CategoryId;
  does: string;
  bestFor: string;
  by: string;
  at: number;
};

export function readSaved(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVED_KEY) ?? "[]") as unknown;
    return Array.isArray(raw) ? raw.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function writeSaved(ids: string[]) {
  localStorage.setItem(SAVED_KEY, JSON.stringify(ids.filter((id) => typeof id === "string")));
}

export function readInbox(): Proposal[] {
  try {
    const raw = JSON.parse(localStorage.getItem(INBOX_KEY) ?? "[]") as unknown;
    if (!Array.isArray(raw)) return [];
    return raw.filter(isProposal);
  } catch {
    return [];
  }
}

export function writeInbox(items: Proposal[]) {
  localStorage.setItem(INBOX_KEY, JSON.stringify(items.filter(isProposal).slice(0, INBOX_MAX)));
}

function clip(value: string, max: number) {
  return value.trim().slice(0, max);
}

export function httpUrl(url: string): string | undefined {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return undefined;
    if (!parsed.hostname) return undefined;
    return parsed.href;
  } catch {
    return undefined;
  }
}

function isProposal(value: unknown): value is Proposal {
  if (!value || typeof value !== "object") return false;
  const item = value as Proposal;
  return (
    typeof item.id === "string" &&
    typeof item.name === "string" &&
    typeof item.domain === "string" &&
    Boolean(httpUrl(item.url))
  );
}

export function domainFromUrl(url: string) {
  const href = httpUrl(url);
  if (!href) return "";
  return new URL(href).hostname.replace(/^www\./, "");
}

export function encodeProposal(item: Proposal) {
  const body = JSON.stringify({
    n: item.name,
    u: item.url,
    c: item.category,
    d: item.does,
    b: item.bestFor,
    y: item.by,
  });
  return btoa(unescape(encodeURIComponent(body)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function decodeProposal(token: string): Proposal | null {
  try {
    if (token.length > 8000) return null;
    const padded = token.replace(/-/g, "+").replace(/_/g, "/") + "==".slice(0, (4 - (token.length % 4)) % 4);
    const parsed = JSON.parse(decodeURIComponent(escape(atob(padded)))) as {
      n?: string;
      u?: string;
      c?: CategoryId;
      d?: string;
      b?: string;
      y?: string;
    };
    if (!parsed.n || !parsed.u) return null;
    const url = httpUrl(parsed.u);
    const domain = url ? domainFromUrl(url) : "";
    if (!url || !domain) return null;
    const category = parsed.c && categoryIds.has(parsed.c) ? parsed.c : "daily";
    return {
      id: `p-${domain}`,
      name: clip(parsed.n, 80),
      url,
      domain,
      category,
      does: clip(parsed.d ?? "", 1200),
      bestFor: clip(parsed.b ?? "", 300),
      by: clip(parsed.y ?? "", 60),
      at: Date.now(),
    };
  } catch {
    return null;
  }
}
