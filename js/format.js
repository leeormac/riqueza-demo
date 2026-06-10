// Riqueza — formatting helpers (Spanish, US).
// Money always tabular lining via CSS class (.money) — these helpers handle the value side.

const usd = new Intl.NumberFormat("es-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

const usdWhole = new Intl.NumberFormat("es-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const hnl = new Intl.NumberFormat("es-US", {
  style: "currency",
  currency: "HNL",
  maximumFractionDigits: 2,
});

const pctFmt = new Intl.NumberFormat("es-US", {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const sharesFmt = new Intl.NumberFormat("es-US", {
  minimumFractionDigits: 4,
  maximumFractionDigits: 4,
});

const dateFmt = new Intl.DateTimeFormat("es-US", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const shortDateFmt = new Intl.DateTimeFormat("es-US", {
  day: "numeric",
  month: "short",
});

export const money = (n) => usd.format(Number(n || 0));
export const moneyWhole = (n) => usdWhole.format(Number(n || 0));
export const hnlMoney = (n) => hnl.format(Number(n || 0));
export const pct = (n) => pctFmt.format(Number(n || 0));
export const pctOf = (a, b) => (b ? pct((a - b) / b) : pct(0));
export const shares = (n) => sharesFmt.format(Number(n || 0));
export const dateLong = (d) => dateFmt.format(d instanceof Date ? d : new Date(d));
export const dateShort = (d) => shortDateFmt.format(d instanceof Date ? d : new Date(d));

// Friendly relative-time: "hoy", "ayer", "hace 3 días", or fall back to short date.
export function relativeEs(d) {
  const now = new Date();
  const then = d instanceof Date ? d : new Date(d);
  const diffMs = now - then;
  const day = 24 * 60 * 60 * 1000;
  const days = Math.floor(diffMs / day);
  if (days <= 0) return "hoy";
  if (days === 1) return "ayer";
  if (days < 7) return `hace ${days} días`;
  return shortDateFmt.format(then);
}

// Simple Spanish riesgo label → chip class
export function riesgoChipClass(riesgo) {
  if (riesgo === "bajo") return "risk-bajo";
  if (riesgo === "medio") return "risk-medio";
  return "risk-medio-alto";
}

export function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Tiny tagged-template html helper. NOT a sanitizer — caller must escape user data
// with escapeHtml() before interpolation. This just lets us keep template strings clean.
export function html(strings, ...values) {
  let out = "";
  strings.forEach((s, i) => {
    out += s;
    if (i < values.length) {
      const v = values[i];
      if (v == null || v === false) out += "";
      else if (Array.isArray(v)) out += v.join("");
      else out += v;
    }
  });
  return out;
}
