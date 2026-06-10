// Riqueza demo — runtime configuration.
// All values here are read by the browser; do NOT put secrets you wouldn't
// publish here, since this is a static client-only demo.

// Paste a free Finnhub API key between the quotes to enable live quotes.
// (https://finnhub.io/register — free tier ~60 req/min). Leave empty for fallback.
export const FINNHUB_API_KEY = "";

// Master switch — set to false to force the fallback snapshot in /data/fallback-prices.json
export const USE_LIVE_DATA = true;

// Quote cache TTL (ms). Finnhub free tier is ~60 req/min — 60 s keeps us safely under.
export const QUOTE_TTL_MS = 60_000;

// FX endpoint (no key needed, CORS-friendly). Falls back to /data/fx-fallback.json on error.
export const FX_ENDPOINT = "https://open.er-api.com/v6/latest/USD";
export const FX_TTL_MS = 60 * 60 * 1000; // 1 hour

// Remittance defaults (demo only — no real money moves).
export const REMITTANCE_DEFAULT_FEE_USD = 1.99;
export const REMITTANCE_CURRENCY = "HNL"; // Honduran Lempira

// Storage prefix for localStorage keys.
export const STORAGE_PREFIX = "riqueza_demo_";
