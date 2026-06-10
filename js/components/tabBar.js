// Persistent bottom tab bar. Five tabs.

import { html, escapeHtml } from "../format.js";

const TABS = [
  { route: "/inicio",   label: "Inicio",   icon: iconHome },
  { route: "/invertir", label: "Invertir", icon: iconLeaf },
  { route: "/aprende",  label: "Aprende",  icon: iconBook },
  { route: "/enviar",   label: "Enviar",   icon: iconPlane },
  { route: "/tarjeta",  label: "Tarjeta",  icon: iconCard },
];

function activeFor(path) {
  for (const t of TABS) if (path.startsWith(t.route)) return t.route;
  return "";
}

export function renderTabBar(currentPath) {
  const active = activeFor(currentPath);
  return html`
    ${TABS.map(t => `
      <button class="tab ${active === t.route ? "active" : ""}"
              data-route="${escapeHtml(t.route)}"
              aria-label="${escapeHtml(t.label)}"
              aria-current="${active === t.route ? "page" : "false"}">
        <span class="icon">${t.icon(active === t.route)}</span>
        <span class="label">${escapeHtml(t.label)}</span>
      </button>
    `).join("")}
  `;
}

export function attachTabBar(el, onNavigate) {
  el.addEventListener("click", (e) => {
    const btn = e.target.closest(".tab");
    if (!btn) return;
    const route = btn.dataset.route;
    if (route) onNavigate(route);
  });
}

// ---- Inline SVG icons (calm, warm, friendly) ----
function s(active) { return active ? "#1E4D3A" : "#8A8073"; }

function iconHome(active) {
  return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${s(active)}" stroke-width="${active ? 2.2 : 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v10h14V10"/></svg>`;
}
function iconLeaf(active) {
  return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${s(active)}" stroke-width="${active ? 2.2 : 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M20 4c-7 0-13 4-13 12 0 2 1 4 2 4 8 0 12-6 12-13V4z"/><path d="M7 20c1-4 4-8 9-10"/></svg>`;
}
function iconBook(active) {
  return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${s(active)}" stroke-width="${active ? 2.2 : 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M4 5a2 2 0 0 1 2-2h11v18H6a2 2 0 0 1-2-2z"/><path d="M17 3v18"/></svg>`;
}
function iconPlane(active) {
  return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${s(active)}" stroke-width="${active ? 2.2 : 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M3 11l18-8-8 18-2-8-8-2z"/></svg>`;
}
function iconCard(active) {
  return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${s(active)}" stroke-width="${active ? 2.2 : 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/><path d="M7 15h4"/></svg>`;
}
