// Idoneidad result — maps answers → perfil, shows recommended portfolio + compound projection.

import { html, escapeHtml, money } from "../format.js";
import * as state from "../state.js";
import { growthChart, compoundProjection } from "../components/chart.js";
import { navigate } from "../app.js";

const PORTFOLIOS = {
  Conservador: {
    assumedReturn: 0.045,
    descripcion: "Más bonos para más calma. Crecimiento estable, sin sustos grandes.",
    mezcla: [
      { ticker: "BND",  pct: 50, color: "#8A8073" },
      { ticker: "SCHD", pct: 25, color: "#D89A2A" },
      { ticker: "VOO",  pct: 25, color: "#1E4D3A" },
    ],
  },
  Moderado: {
    assumedReturn: 0.07,
    descripcion: "Una mezcla balanceada. Crecer con calma, con un poco de protección.",
    mezcla: [
      { ticker: "VOO",  pct: 35, color: "#1E4D3A" },
      { ticker: "VTI",  pct: 25, color: "#43A85B" },
      { ticker: "VXUS", pct: 20, color: "#2D7DD2" },
      { ticker: "BND",  pct: 20, color: "#8A8073" },
    ],
  },
  "Crecimiento (largo plazo)": {
    assumedReturn: 0.085,
    descripcion: "Más acciones para más crecimiento. Aceptas altibajos a cambio del largo plazo.",
    mezcla: [
      { ticker: "VTI",  pct: 40, color: "#43A85B" },
      { ticker: "VOO",  pct: 30, color: "#1E4D3A" },
      { ticker: "VXUS", pct: 25, color: "#2D7DD2" },
      { ticker: "BND",  pct:  5, color: "#8A8073" },
    ],
  },
};

function mapToProfile(draft) {
  // Simple scoring: horizonte + tolerancia weigh most; experiencia nudges.
  let score = 0;
  if (draft.horizonte === "corto") score -= 2;
  if (draft.horizonte === "medio") score += 0;
  if (draft.horizonte === "largo") score += 2;
  if (draft.tolerancia === "vender") score -= 2;
  if (draft.tolerancia === "esperar") score += 1;
  if (draft.tolerancia === "comprar") score += 2;
  if (draft.experiencia === "nunca") score -= 1;
  if (draft.experiencia === "experiencia") score += 1;
  if (score <= -1) return "Conservador";
  if (score >= 3)  return "Crecimiento (largo plazo)";
  return "Moderado";
}

export function renderResultado() {
  const draft = state.get().onboardingDraft || {};
  const perfil = mapToProfile(draft);
  const port = PORTFOLIOS[perfil];
  const aporte = draft.aporteMensual ?? 100;
  const years = 20;
  const projection = compoundProjection(aporte, years, port.assumedReturn);
  const finalVal = projection[projection.length - 1];
  const totalAportado = aporte * 12 * years;

  const labels = ["Hoy", `${Math.round(years/2)}a`, `${years}a`];

  const view = html`
    <button class="btn text" id="backBtn" style="padding-left:0;">Atrás</button>

    <div class="eyebrow mt-3">Tu perfil</div>
    <h1 style="font-size:30px; color: var(--c-selva);">Inversionista<br/><span style="color: var(--c-barro);">${escapeHtml(perfil)}</span></h1>
    <p class="muted mt-3" style="font-size:15px;">${escapeHtml(port.descripcion)}</p>

    <div class="card warm mt-5">
      <div class="card-title">Cartera sugerida</div>
      <div class="alloc mt-3" role="img" aria-label="Composición de la cartera sugerida">
        ${port.mezcla.map(m => `<div class="alloc-seg" style="width:${m.pct}%; background:${m.color};" title="${m.ticker} ${m.pct}%"></div>`).join("")}
      </div>
      <div class="alloc-legend">
        ${port.mezcla.map(m => `
          <span class="item-mini"><span class="swatch" style="background:${m.color};"></span>${m.ticker} ${m.pct}%</span>
        `).join("")}
      </div>
      <p class="caption mt-3">Diversificada con fondos de bajo costo. Puedes ajustarla cuando quieras.</p>
    </div>

    <div class="card mt-4">
      <div class="row between">
        <div class="card-title">Si siembras ${money(aporte)} al mes</div>
        <span class="chip outline">${years} años</span>
      </div>
      <div class="mt-3">${growthChart(projection, { labels })}</div>
      <div class="row between mt-3">
        <div>
          <div class="caption">Total aportado</div>
          <div class="money" style="font-weight:600;">${money(totalAportado)}</div>
        </div>
        <div style="text-align:right;">
          <div class="caption">Valor proyectado</div>
          <div class="money" style="font-weight:600; color: var(--c-selva);">${money(finalVal)}</div>
        </div>
      </div>
      <p class="caption mt-3">Estimación educativa, no una garantía. Asume ${(port.assumedReturn*100).toFixed(1)}% anual.</p>
    </div>

    <p class="serif-quote mt-5 center-text" style="font-style:italic;">
      “Invertir no es apostar: es sembrar hoy para cosechar mañana.”
    </p>

    <div class="sticky-foot mt-6 stack gap-3">
      <button class="btn primary block" id="continuar">Continuar — conecta tu banco</button>
      <button class="btn text block" id="volver">Cambiar mis respuestas</button>
    </div>
  `;

  return {
    html: view,
    onMount(root) {
      // Save chosen perfil to state so the rest of the app can use it.
      state.update((s) => {
        s.perfil = {
          tipo: perfil,
          objetivo: draft.objetivo,
          horizonte: draft.horizonte === "largo" ? "10+ años" : (draft.horizonte === "medio" ? "4 a 9 años" : "1 a 3 años"),
          aporteMensual: aporte,
        };
      });

      root.querySelector("#continuar").addEventListener("click", () => navigate("/conectar-banco"));
      root.querySelector("#volver").addEventListener("click", () => { location.hash = "#/idoneidad/1"; });
      root.querySelector("#backBtn").addEventListener("click", () => { location.hash = "#/idoneidad/5"; });
    },
  };
}
