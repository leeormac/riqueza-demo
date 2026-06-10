// Riqueza — FX layer for remittances. USD → HNL primary, with graceful fallback.

import { FX_ENDPOINT, FX_TTL_MS, STORAGE_PREFIX } from "../../config.js";

const CACHE_KEY = STORAGE_PREFIX + "fx_cache";
const STATUS_KEY = STORAGE_PREFIX + "fx_status";

let mem = null; // { rates: {HNL: x, ...}, ts, source }
let status = "live";

function readDisk() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) mem = JSON.parse(raw);
  } catch {}
}
function writeDisk() {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(mem)); } catch {}
}
readDisk();

function setStatus(s) {
  status = s;
  try { localStorage.setItem(STATUS_KEY, s); } catch {}
}

export function getStatus() { return status; }

async function loadFallback() {
  const r = await fetch("./data/fx-fallback.json");
  return r.json();
}

export async function getFxRates() {
  if (mem && Date.now() - mem.ts < FX_TTL_MS) return mem;
  try {
    const r = await fetch(FX_ENDPOINT, { mode: "cors" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json();
    const rates = j.rates || j.conversion_rates || null;
    if (!rates || !rates.HNL) throw new Error("respuesta sin HNL");
    mem = { rates, ts: Date.now(), source: "live" };
    writeDisk();
    setStatus("live");
    return mem;
  } catch (e) {
    console.info("FX live falló, usando fallback:", e.message);
    const fb = await loadFallback();
    mem = { rates: fb.rates, ts: Date.now(), source: "fallback" };
    setStatus("delayed");
    return mem;
  }
}

export async function getRate(currency = "HNL") {
  const fx = await getFxRates();
  return fx.rates[currency] || 0;
}
