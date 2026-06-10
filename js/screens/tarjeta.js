// Tarjeta — solicitud (dignified, simulated), card visual, recent purchases,
// accrued cashback, auto-invertir toggle that sweeps cashback into VOO.

import { html, escapeHtml, money } from "../format.js";
import * as state from "../state.js";
import { getQuote } from "../api/market.js";
import { showToast } from "../components/toast.js";
import { celebrate } from "../components/confetti.js";
import { showSheet, closeSheet } from "../components/sheet.js";
import { navigate } from "../app.js";

// Seed example purchases used the first time the user sees the card screen.
const SEEDED_PURCHASES = [
  { id: "p1", merchant: "Supermercado La Bodega", categoria: "Comida",     monto: 84.20, fecha: addDays(new Date(), -1).toISOString() },
  { id: "p2", merchant: "Gasolinera Shell",       categoria: "Transporte", monto: 42.18, fecha: addDays(new Date(), -3).toISOString() },
  { id: "p3", merchant: "Farmacia Nueva",         categoria: "Salud",      monto: 15.40, fecha: addDays(new Date(), -5).toISOString() },
];

function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }

export async function renderTarjeta() {
  const s = state.get();
  const t = s.tarjeta;

  if (!t.aprobada) {
    return renderTarjetaIntro();
  }

  // Seed initial purchases once
  if ((t.compras || []).length === 0 && !sessionStorage.getItem("riqueza_tarjeta_seeded")) {
    SEEDED_PURCHASES.forEach(p => state.addPurchase(p));
    sessionStorage.setItem("riqueza_tarjeta_seeded", "1");
  }

  const tarjeta = state.get().tarjeta; // re-read after seeding
  const compras = tarjeta.compras || [];

  const view = html`
    <h1 class="serif" style="font-size:26px; color: var(--c-selva);">Tarjeta Riqueza</h1>
    <p class="muted small">Gastar inteligente, sembrar al mismo tiempo.</p>

    <div class="mt-4">
      ${tarjetaVisual(s.user?.nombreCompleto || "Tony Reyes", tarjeta.ultimos4)}
    </div>

    <div class="card mt-4">
      <div class="row between">
        <div>
          <div class="caption">Cashback acumulado</div>
          <div class="big-money lg mt-1" style="color: var(--c-selva);" id="cbAcum">${money(tarjeta.cashbackAcumulado)}</div>
        </div>
        <div style="text-align:right;">
          <div class="caption">Tasa</div>
          <div style="font-weight:600;" class="money">${tarjeta.cashbackPct}%</div>
        </div>
      </div>
    </div>

    <div class="row-toggle mt-4">
      <div>
        <div class="title">Auto-invertir mi cashback</div>
        <div class="desc">Tu cashback siembra solo. Se invierte en tu cartera apenas se acumula.</div>
      </div>
      <button class="toggle ${tarjeta.autoInvertir ? "on" : ""}" id="autoToggle" role="switch" aria-checked="${tarjeta.autoInvertir}" aria-label="Auto-invertir cashback">
        <span class="knob"></span>
      </button>
    </div>

    <div class="row gap-2 mt-3">
      <button class="btn secondary" id="sweepBtn" style="flex:1;" ${tarjeta.cashbackAcumulado > 0 ? "" : "disabled"}>Sembrar ahora</button>
      <button class="btn text" id="addPurchase" style="flex:1;">+ Compra de prueba</button>
    </div>

    <h2 class="mt-5" style="font-size:18px;">Compras recientes</h2>
    <div class="list mt-2" id="purchaseList">
      ${compras.length === 0
        ? `<div class="card tight muted small">Aún no hay compras.</div>`
        : compras.slice(0, 8).map(renderPurchaseRow).join("")}
    </div>

    <p class="disclaimer mt-5">Demo · Sin dinero real · Términos claros, sin letras chiquitas.</p>
  `;

  return {
    html: view,
    onMount(root) {
      const autoToggle = root.querySelector("#autoToggle");
      autoToggle.addEventListener("click", async () => {
        state.toggleAutoInvest();
        const isOn = state.get().tarjeta.autoInvertir;
        autoToggle.classList.toggle("on", isOn);
        autoToggle.setAttribute("aria-checked", String(isOn));
        if (isOn && state.get().tarjeta.cashbackAcumulado > 0) {
          // Immediately sweep current cashback
          const q = await getQuote("VOO");
          const swept = state.sweepCashbackIntoCartera(q.c);
          if (swept) {
            celebrate({ count: 18 });
            showToast(`Tu cashback siembra solo. Sembraste ${money(swept)} en VOO.`);
            await rerender();
          } else {
            showToast("Auto-invertir activado. Tu próximo cashback se sembrará solo.");
          }
        }
      });

      root.querySelector("#sweepBtn").addEventListener("click", async () => {
        const q = await getQuote("VOO");
        const swept = state.sweepCashbackIntoCartera(q.c);
        if (!swept) {
          showToast("Aún no hay cashback para sembrar.");
          return;
        }
        celebrate({ count: 18 });
        showToast(`Sembraste ${money(swept)} en VOO.`);
        await rerender();
      });

      root.querySelector("#addPurchase").addEventListener("click", async () => {
        openAddPurchaseSheet(async () => {
          // After purchase added, if auto-invest is on, sweep automatically.
          if (state.get().tarjeta.autoInvertir) {
            const q = await getQuote("VOO");
            state.sweepCashbackIntoCartera(q.c);
          }
          await rerender();
        });
      });
    },
  };
}

async function rerender() {
  const root = document.getElementById("viewRoot");
  if (!root) return;
  const next = await renderTarjeta();
  root.innerHTML = `<div class="view">${next.html}</div>`;
  if (next.onMount) next.onMount(document.getElementById("viewRoot"));
}

function tarjetaVisual(nombre, ultimos4) {
  return `
    <div class="tarjeta-visual" role="img" aria-label="Tarjeta Riqueza terminada en ${escapeHtml(ultimos4)}">
      <div class="row between">
        <div class="wm">Riqueza</div>
        <div style="font-family: var(--ff-serif); font-size:14px; opacity:0.85;">Tarjeta</div>
      </div>
      <div class="num">•••• •••• •••• ${escapeHtml(ultimos4)}</div>
      <div class="row between">
        <div>
          <div style="font-size:10px; opacity:0.7; text-transform:uppercase; letter-spacing:0.12em;">Titular</div>
          <div class="name">${escapeHtml(nombre)}</div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:10px; opacity:0.7; text-transform:uppercase; letter-spacing:0.12em;">Vence</div>
          <div class="name">06 / 30</div>
        </div>
      </div>
    </div>
  `;
}

function renderPurchaseRow(p) {
  const cb = +(p.monto * 0.02).toFixed(2);
  return `
    <div class="item" style="cursor:default;">
      <div class="leading" style="background: var(--c-cafe-08); color: var(--c-cafe);">${categoryGlyph(p.categoria)}</div>
      <div class="main">
        <div class="title">${escapeHtml(p.merchant)}</div>
        <div class="sub">${escapeHtml(p.categoria)}</div>
      </div>
      <div class="trailing">
        <div class="price money">${money(p.monto)}</div>
        <div class="caption money" style="color: var(--c-selva);">+${money(cb)} cashback</div>
      </div>
    </div>
  `;
}

function categoryGlyph(c) {
  const map = { "Comida": "🛒", "Transporte": "⛽", "Salud": "💊", "Ropa": "👕", "Otros": "🧾" };
  return map[c] || "🧾";
}

function openAddPurchaseSheet(onClose) {
  const merchants = [
    { merchant: "Restaurante El Patio", categoria: "Comida",      monto: 32.50 },
    { merchant: "Uber",                 categoria: "Transporte",  monto: 18.75 },
    { merchant: "Tienda de Ropa",       categoria: "Ropa",        monto: 64.00 },
    { merchant: "Farmacia",             categoria: "Salud",       monto: 22.10 },
  ];
  showSheet({
    title: "Compra de prueba",
    ariaLabel: "Agregar una compra de prueba",
    html: `
      <p class="caption">Elige un comercio para simular una compra. Tu cashback subirá al instante.</p>
      <div class="list mt-3" id="seedList">
        ${merchants.map((m, i) => `
          <button class="item" data-i="${i}">
            <div class="leading" style="background: var(--c-cafe-08); color: var(--c-cafe);">${categoryGlyph(m.categoria)}</div>
            <div class="main">
              <div class="title">${escapeHtml(m.merchant)}</div>
              <div class="sub">${escapeHtml(m.categoria)}</div>
            </div>
            <div class="trailing"><div class="price money">${money(m.monto)}</div></div>
          </button>
        `).join("")}
      </div>
      <button class="btn text block mt-3" id="cancelBtn">Cancelar</button>
    `,
  });
  document.getElementById("cancelBtn")?.addEventListener("click", () => closeSheet());
  document.getElementById("seedList")?.querySelectorAll("[data-i]").forEach(b => {
    b.addEventListener("click", () => {
      const i = Number(b.dataset.i);
      const m = merchants[i];
      const p = { id: "p_" + Date.now().toString(36), merchant: m.merchant, categoria: m.categoria, monto: m.monto, fecha: new Date().toISOString() };
      state.addPurchase(p);
      closeSheet();
      onClose?.();
    });
  });
}

// =========== Intro / solicitud ===========
function renderTarjetaIntro() {
  const view = html`
    <h1 class="serif" style="font-size:26px; color: var(--c-selva);">Tarjeta Riqueza</h1>
    <p class="muted small">Gana cashback en cada compra. Inviértelo automáticamente.</p>

    <div class="mt-4">
      ${tarjetaVisual("Tu nombre aquí", "0428")}
    </div>

    <div class="card mt-4">
      <div class="card-title">Lo que recibes, sin letra chiquita</div>
      <ul style="padding-left: 18px; margin: 10px 0 0; font-size:14px; line-height:1.6;">
        <li>2% de cashback en todas tus compras.</li>
        <li>Cero comisión anual.</li>
        <li>Tu cashback puede sembrarse solo en tu cartera.</li>
        <li>Términos en español, claros y honestos.</li>
      </ul>
    </div>

    <p class="serif-quote mt-4" style="font-style:italic; color: var(--c-barro); font-size:18px;">Tu cashback siembra solo.</p>

    <div class="sticky-foot mt-6">
      <button class="btn primary block" data-go="/tarjeta/solicitud">Solicitar la tarjeta</button>
    </div>
  `;
  return { html: view };
}

export async function renderTarjetaSolicitud() {
  const view = html`
    <button class="btn text" id="backBtn" style="padding-left:0;">← Volver</button>
    <h1 class="serif mt-2" style="font-size:24px; color: var(--c-selva);">Solicitud rápida</h1>
    <p class="muted small">Datos básicos. Sin sorpresas.</p>

    <form id="solForm" class="stack gap-3 mt-4">
      <div class="field">
        <label>Nombre completo</label>
        <input class="input" value="Antonio Reyes" />
      </div>
      <div class="field">
        <label>Correo</label>
        <input class="input" value="tony@ejemplo.com" />
      </div>
      <div class="field">
        <label>Ingreso mensual aproximado</label>
        <input class="input" value="$3,200" />
        <span class="helper">Lo usamos sólo para fijar tu límite.</span>
      </div>
      <button class="btn primary block" type="submit">Enviar solicitud</button>
    </form>

    <p class="caption mt-4">Demo · Aprobación simulada. Sin verificación real de crédito.</p>
  `;

  return {
    html: view,
    onMount(root) {
      root.querySelector("#backBtn").addEventListener("click", () => navigate("/tarjeta"));
      root.querySelector("#solForm").addEventListener("submit", (e) => {
        e.preventDefault();
        // Simulated processing
        showSheet({
          centered: true,
          ariaLabel: "Aprobando solicitud",
          html: `
            <div class="center-text stack gap-3" style="align-items:center;">
              <div style="
                width:48px; height:48px; border-radius:50%;
                border:3px solid var(--c-niebla);
                border-top-color: var(--c-selva);
                animation: spin 1.1s linear infinite;
              "></div>
              <h2 style="font-size:20px; color: var(--c-selva);">Revisando…</h2>
              <p class="muted small">Esto tarda un momento.</p>
            </div>
            <style>@keyframes spin{to{transform:rotate(360deg)}}</style>
          `,
        });
        setTimeout(() => {
          state.applyForCard();
          celebrate({ count: 24 });
          closeSheet();
          showSheet({
            centered: true,
            ariaLabel: "Tarjeta aprobada",
            html: `
              <div class="center-text stack gap-3" style="align-items:center;">
                <div style="width:64px; height:64px; border-radius:50%; background: var(--c-triunfo); color: var(--c-hueso); display:grid; place-items:center;">
                  <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
                <h2 class="serif" style="font-size:22px; color: var(--c-selva);">¡Aprobada!</h2>
                <p class="small">Tu tarjeta Riqueza está lista para sembrar.</p>
                <button class="btn primary block mt-4" id="goCard">Ver mi tarjeta</button>
              </div>
            `,
          });
          document.getElementById("goCard")?.addEventListener("click", () => {
            closeSheet();
            navigate("/tarjeta");
          });
        }, 1300);
      });
    },
  };
}
