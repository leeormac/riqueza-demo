// Simulated bank-link flow (Plaid-style). Three small steps in one screen with stage state.

import { html, escapeHtml } from "../format.js";
import * as state from "../state.js";
import { navigate } from "../app.js";

const BANCOS = [
  { id: "chase",   nombre: "Chase",            color: "#117ACA" },
  { id: "boa",     nombre: "Bank of America",  color: "#012169" },
  { id: "wells",   nombre: "Wells Fargo",      color: "#B31B1B" },
  { id: "citi",    nombre: "Citibank",         color: "#1E4D86" },
  { id: "chime",   nombre: "Chime",            color: "#1EC677" },
  { id: "generic", nombre: "Otro banco",       color: "#8A8073" },
];

let stage = "pick"; // "pick" | "login" | "linking" | "done"
let chosen = null;

export function renderConectarBanco() {
  // Reset stage on re-entry from outside
  if (location.hash === "#/conectar-banco" && !sessionStorage.getItem("riqueza_bank_inflight")) {
    stage = "pick"; chosen = null;
  }

  let inner;
  if (stage === "pick") inner = pickStage();
  else if (stage === "login") inner = loginStage();
  else if (stage === "linking") inner = linkingStage();
  else inner = doneStage();

  const view = html`
    <button class="btn text" id="backBtn" style="padding-left:0;">Atrás</button>
    <div class="eyebrow mt-3">Paso 2 de 3</div>
    ${inner}
  `;

  return {
    html: view,
    onMount(root) {
      root.querySelector("#backBtn").addEventListener("click", () => {
        if (stage === "pick") navigate("/idoneidad/resultado");
        else { stage = "pick"; chosen = null; sessionStorage.removeItem("riqueza_bank_inflight"); rerender(); }
      });

      if (stage === "pick") {
        root.querySelectorAll("[data-bank]").forEach(btn => {
          btn.addEventListener("click", () => {
            chosen = BANCOS.find(b => b.id === btn.dataset.bank);
            stage = "login";
            sessionStorage.setItem("riqueza_bank_inflight", "1");
            rerender();
          });
        });
      } else if (stage === "login") {
        const form = root.querySelector("#loginForm");
        form.addEventListener("submit", (e) => {
          e.preventDefault();
          stage = "linking";
          rerender();
          // Simulated wait
          setTimeout(() => {
            const last4 = String(Math.floor(1000 + Math.random() * 9000));
            state.update((s) => {
              s.banco = { vinculado: true, nombre: chosen.nombre, ultimos4: last4 };
            });
            stage = "done";
            // Keep the in-flight flag set so the rerender doesn't reset stage to "pick".
            // It's cleared when the user actually moves on to /fondear.
            rerender();
          }, 1400);
        });
      } else if (stage === "done") {
        root.querySelector("#sigueBtn").addEventListener("click", () => {
          sessionStorage.removeItem("riqueza_bank_inflight");
          navigate("/fondear");
        });
      }
    },
  };

  function rerender() {
    const root = document.getElementById("viewRoot");
    if (!root) return;
    const next = renderConectarBanco();
    root.innerHTML = `<div class="view">${next.html}</div>`;
    next.onMount(document.getElementById("viewRoot"));
  }
}

function pickStage() {
  return html`
    <h1 class="mt-3" style="font-size:28px; color: var(--c-selva);">Conecta tu banco</h1>
    <p class="muted mt-2 small">Riqueza usa una conexión segura para mover dinero desde tu cuenta. Nunca guardamos tu contraseña.</p>

    <div class="list mt-5">
      ${BANCOS.map(b => `
        <button class="brand-tile" data-bank="${b.id}" aria-label="${escapeHtml(b.nombre)}">
          <span class="logo" style="background:${b.color};">${escapeHtml(b.nombre.split(" ").map(w => w[0]).slice(0,2).join(""))}</span>
          <span style="flex:1; font-weight:600;">${escapeHtml(b.nombre)}</span>
          <span class="muted small">Conectar</span>
        </button>
      `).join("")}
    </div>

    <p class="caption mt-5">Demo · Conexión bancaria simulada. Sin dinero real.</p>
  `;
}

function loginStage() {
  return html`
    <h1 class="mt-3" style="font-size:26px; color: var(--c-selva);">Inicia sesión en ${escapeHtml(chosen.nombre)}</h1>
    <p class="muted mt-2 small">Esta pantalla es una simulación. No escribas datos reales.</p>

    <form id="loginForm" class="stack gap-4 mt-5">
      <div class="field">
        <label>Usuario</label>
        <input class="input" value="tony.demo" autocomplete="off" />
      </div>
      <div class="field">
        <label>Contraseña</label>
        <input class="input" type="password" value="••••••••" autocomplete="off" />
      </div>
      <button class="btn primary block" type="submit">Iniciar sesión segura</button>
      <p class="caption center-text">Conexión cifrada · Tus credenciales no se guardan en Riqueza.</p>
    </form>
  `;
}

function linkingStage() {
  return html`
    <div class="stack center-text gap-3 mt-7" style="align-items:center; padding:24px 8px;">
      <div class="spinner" aria-hidden="true" style="
        width:48px; height:48px; border-radius:50%;
        border:3px solid var(--c-niebla);
        border-top-color: var(--c-selva);
        animation: spin 1.1s linear infinite;
      "></div>
      <h2 style="font-size:22px; color: var(--c-selva);">Vinculando tu cuenta…</h2>
      <p class="muted small">Tomamos un momento para confirmar todo está bien.</p>
    </div>
    <style>@keyframes spin{to{transform:rotate(360deg)}}</style>
  `;
}

function doneStage() {
  return html`
    <div class="stack center-text gap-3 mt-7" style="align-items:center; padding:24px 8px;">
      <div style="
        width:72px; height:72px; border-radius:50%;
        background: var(--c-selva); color: var(--c-hueso);
        display:grid; place-items:center;
      ">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
      </div>
      <h1 style="font-size:26px; color: var(--c-selva);">Cuenta vinculada</h1>
      <p class="muted small">${escapeHtml(chosen.nombre)} · termina en ${escapeHtml(state.get().banco?.ultimos4 || "")}</p>
    </div>

    <div class="sticky-foot mt-6">
      <button class="btn primary block" id="sigueBtn">Continuar — fondea tu cuenta</button>
    </div>
  `;
}
