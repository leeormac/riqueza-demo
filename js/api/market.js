// Riqueza — market data layer (Finnhub) with in-memory + localStorage cache
// and graceful static fallback so the demo never looks broken.

import { FINNHUB_API_KEY, USE_LIVE_DATA, QUOTE_TTL_MS, STORAGE_PREFIX } from "../../config.js";

const CACHE_KEY = STORAGE_PREFIX + "quote_cache";
const STATUS_KEY = STORAGE_PREFIX + "quote_status"; // "live" | "delayed"

const mem = new Map();           // ticker -> { c, d, dp, ts }
let fallback = null;             // lazy load fallback-prices.json
let status = "live";             // "live" or "delayed"

function readDiskCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    Object.entries(parsed).forEach(([k, v]) => mem.set(k, v));
  } catch {}
}
function writeDiskCache() {
  try {
    const obj = {};
    mem.forEach((v, k) => { obj[k] = v; });
    localStorage.setItem(CACHE_KEY, JSON.stringify(obj));
  } catch {}
}

readDiskCache();

async function loadFallback() {
  if (fallback) return fallback;
  try {
    const r = await fetch("./data/fallback-prices.json");
    fallback = await r.json();
  } catch (e) {
    console.warn("Sin fallback de precios:", e);
    fallback = { quotes: {} };
  }
  return fallback;
}

function fresh(entry) {
  return entry && Date.now() - entry.ts < QUOTE_TTL_MS;
}

function setStatus(s) {
  status = s;
  try { localStorage.setItem(STATUS_KEY, s); } catch {}
}

export function getStatus() { return status; }

// Public: get a single quote (cached + cached-fallback path).
// Returns shape: { c: current, d: change, dp: change pct, source: 'live'|'cache'|'fallback' }
export async function getQuote(ticker) {
  ticker = String(ticker).toUpperCase();
  const cached = mem.get(ticker);
  if (fresh(cached)) {
    return { ...cached, source: cached.source || "cache" };
  }
  // Try live.
  if (USE_LIVE_DATA && FINNHUB_API_KEY) {
    try {
      const r = await fetch(
        `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(ticker)}&token=${encodeURIComponent(FINNHUB_API_KEY)}`,
        { mode: "cors" }
      );
      if (!r.ok) throw new Error("HTTP " + r.status);
      const j = await r.json();
      // Finnhub returns 0s if the symbol isn't tradeable for the free tier — treat that as failure.
      if (!j || typeof j.c !== "number" || j.c === 0) throw new Error("respuesta vacía");
      const entry = { c: j.c, d: j.d ?? 0, dp: j.dp ?? 0, ts: Date.now(), source: "live" };
      mem.set(ticker, entry);
      writeDiskCache();
      setStatus("live");
      return entry;
    } catch (e) {
      // Fall through to fallback / cache.
      console.info(`Finnhub falló para ${ticker}, usando fallback:`, e.message);
    }
  }
  // Fall back to static snapshot.
  const fb = await loadFallback();
  const q = fb.quotes?.[ticker];
  if (q) {
    const entry = { c: q.c, d: q.d, dp: q.dp, ts: Date.now(), source: "fallback" };
    mem.set(ticker, entry);
    setStatus("delayed");
    return entry;
  }
  // Last resort: any stale cached value.
  if (cached) return { ...cached, source: "cache" };
  setStatus("delayed");
  return { c: 0, d: 0, dp: 0, ts: Date.now(), source: "missing" };
}

// Batch helper.
export async function getQuotes(tickers) {
  const out = {};
  await Promise.all(tickers.map(async (t) => { out[t.toUpperCase()] = await getQuote(t); }));
  return out;
}

// Generate a plausible warm sparkline series from the current price.
// Real history endpoint isn't on the free Finnhub tier; this gives a calm,
// reassuring shape for the demo without ever displaying live OHLC.
export function syntheticSeries(currentPrice, points = 30, dailyVol = 0.012, seed = 1) {
  if (!currentPrice) return [];
  // Mulberry-32 deterministic PRNG so each ticker draws the same shape per session.
  let s = (seed * 2654435761) >>> 0;
  const rand = () => {
    s |= 0; s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // Walk backwards from currentPrice with mild drift + noise.
  const series = new Array(points);
  let p = currentPrice;
  for (let i = points - 1; i >= 0; i--) {
    series[i] = +p.toFixed(2);
    const drift = -0.0005; // slight upward bias forward => slight downward bias going back
    const shock = (rand() - 0.5) * 2 * dailyVol;
    p = p / (1 + drift + shock);
  }
  return series;
}
