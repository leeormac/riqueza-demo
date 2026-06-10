// Riqueza — bootstrap, hash router, and global UI shell wiring.

import * as state from "./state.js";
import { renderTabBar, attachTabBar } from "./components/tabBar.js";

import { renderBienvenida }   from "./screens/bienvenida.js";
import { renderIdoneidad }    from "./screens/idoneidad.js";
import { renderResultado }    from "./screens/resultado.js";
import { renderConectarBanco }from "./screens/conectarBanco.js";
import { renderFondear }      from "./screens/fondear.js";
import { renderInicio }       from "./screens/inicio.js";
import { renderInvertir, renderTickerDetail, renderComprar, renderCartera } from "./screens/invertir.js";
import { renderAprende, renderLeccion } from "./screens/aprende.js";
import { renderEnviar, renderEnviarConfirmar } from "./screens/enviar.js";
import { renderTarjeta, renderTarjetaSolicitud } from "./screens/tarjeta.js";
import { renderPerfil } from "./screens/perfil.js";

// =========== Router ===========
const routes = [
  { path: /^\/?$/,                       handler: routeDefault,         hidesChrome: true },
  { path: /^\/bienvenida$/,              handler: renderBienvenida,     hidesChrome: true },
  { path: /^\/idoneidad(?:\/\d+)?$/,     handler: renderIdoneidad,      hidesChrome: true },
  { path: /^\/idoneidad\/resultado$/,    handler: renderResultado,      hidesChrome: true },
  { path: /^\/conectar-banco$/,          handler: renderConectarBanco,  hidesChrome: true },
  { path: /^\/fondear$/,                 handler: renderFondear,        hidesChrome: true },

  { path: /^\/inicio$/,                  handler: renderInicio },
  { path: /^\/invertir$/,                handler: renderInvertir },
  { path: /^\/invertir\/cartera$/,       handler: renderCartera },
  { path: /^\/invertir\/([A-Z]+)$/,      handler: (params) => renderTickerDetail({ ticker: params[1] }) },
  { path: /^\/invertir\/([A-Z]+)\/comprar$/, handler: (params) => renderComprar({ ticker: params[1] }) },

  { path: /^\/aprende$/,                 handler: renderAprende },
  { path: /^\/aprende\/([\w-]+)$/,       handler: (params) => renderLeccion({ id: params[1] }) },

  { path: /^\/enviar$/,                  handler: renderEnviar },
  { path: /^\/enviar\/confirmar$/,       handler: renderEnviarConfirmar },

  { path: /^\/tarjeta$/,                 handler: renderTarjeta },
  { path: /^\/tarjeta\/solicitud$/,      handler: renderTarjetaSolicitud },

  { path: /^\/perfil$/,                  handler: renderPerfil },
];

function routeDefault() {
  const s = state.get();
  navigate(s.onboarded ? "/inicio" : "/bienvenida", { replace: true });
  return null;
}

function getPath() {
  const h = location.hash || "#/";
  return h.startsWith("#") ? h.slice(1) : h;
}

export function navigate(path, opts = {}) {
  if (!path.startsWith("/")) path = "/" + path;
  const target = "#" + path;
  if (opts.replace) location.replace(target);
  else location.hash = target;
}

async function dispatch() {
  const path = getPath();
  const s = state.get();

  // Gate: if not onboarded and not heading into the onboarding flow, redirect to bienvenida.
  const onboardingPrefixes = ["/bienvenida", "/idoneidad", "/conectar-banco", "/fondear"];
  if (!s.onboarded && !onboardingPrefixes.some((p) => path === p || path.startsWith(p + "/")) && path !== "/") {
    navigate("/bienvenida", { replace: true });
    return;
  }

  let matched = null;
  let params = null;
  for (const r of routes) {
    const m = path.match(r.path);
    if (m) { matched = r; params = m; break; }
  }
  if (!matched) {
    navigate("/inicio", { replace: true });
    return;
  }

  // Render
  const result = await matched.handler(params);
  if (result == null) return; // handler navigated already
  mountView(result.html);

  // Chrome (header + tab bar) visibility per route.
  toggleChrome(!matched.hidesChrome);

  // Tab bar active state
  updateTabBar(path);

  // Post-mount hook
  if (typeof result.onMount === "function") {
    await result.onMount(document.getElementById("viewRoot"));
  }

  // Scroll body to top
  const body = document.getElementById("appBody");
  if (body) body.scrollTop = 0;
}

function mountView(htmlStr) {
  const root = document.getElementById("viewRoot");
  root.innerHTML = `<div class="view">${htmlStr}</div>`;
}

function toggleChrome(show) {
  const header = document.getElementById("appHeader");
  const tab = document.getElementById("tabbar");
  const body = document.getElementById("appBody");
  if (show) {
    header.hidden = false;
    tab.hidden = false;
    body.classList.remove("no-tabs");
  } else {
    header.hidden = true;
    tab.hidden = true;
    body.classList.add("no-tabs");
  }
}

function updateTabBar(path) {
  const el = document.getElementById("tabbar");
  if (!el || el.hidden) return;
  el.innerHTML = renderTabBar(path);
}

// =========== Event wiring ===========
function wireGlobalEvents() {
  // Global delegated navigation: any element with data-go="/path" navigates.
  document.addEventListener("click", (e) => {
    const goEl = e.target.closest("[data-go]");
    if (goEl) {
      e.preventDefault();
      navigate(goEl.dataset.go);
      return;
    }
  });

  // Header buttons
  document.getElementById("goHome").addEventListener("click", () => navigate("/inicio"));
  document.getElementById("goPerfil").addEventListener("click", () => navigate("/perfil"));

  // Tab bar delegate
  attachTabBar(document.getElementById("tabbar"), (route) => navigate(route));

  // Hash router
  window.addEventListener("hashchange", dispatch);
}

// =========== Boot ===========
async function boot() {
  await state.init();
  wireGlobalEvents();
  // Initial dispatch
  if (!location.hash) navigate("/", { replace: true });
  await dispatch();
}

boot().catch((e) => {
  console.error(e);
  const root = document.getElementById("viewRoot");
  if (root) root.innerHTML = `<div class="card lg" style="margin:24px;">
    <h2 class="mb-2">Algo no salió bien</h2>
    <p class="muted">La demo no pudo iniciar. Recarga la página.</p>
  </div>`;
});

// expose for screens (avoids circular import gymnastics)
window.__riqueza__ = { navigate };
