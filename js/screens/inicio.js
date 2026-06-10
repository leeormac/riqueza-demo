// Inicio (dashboard) — greeting, balance card, portfolio glimpse, El camino, recent activity.

import { html, escapeHtml, money, relativeEs } from "../format.js";
import * as state from "../state.js";
import { getQuotes, getStatus as marketStatus } from "../api/market.js";
import { growthChart } from "../components/chart.js";
import { progressPath } from "../components/progressPath.js";
import { navigate } from "../app.js";

export function renderInicio() {
  const s = state.get();
  const name = s.user?.nombre ?? "amigo";
  const tickers = (s.cartera.holdings || []).map(h => h.ticker);
  const hist = s.cartera.history || [];
  const histVals = hist.map(h => h.valor);
  const histLabels = hist.map(h => h.mes);

  // Recent activity from remesas + lessons + holdings
  const activity = buildActivity(s);

  const view = html`
    <section class="hero" style="padding-top:8px; padding-bottom: 4px;">
      <div class="eyebrow">Hola, ${escapeHtml(name)}</div>
      <h1 class="serif" style="font-size:24px; color: var(--c-selva); letter-spacing:-0.005em;">
        Vamos paso a paso.
      </h1>
    </section>

    <div class="card dark" style="background: linear-gradient(150deg, var(--c-selva) 0%, #163724 100%);">
      <div class="row between">
        <span class="caption" style="color: rgba(245,236,221,0.75);">Disponible para invertir</span>
        <span class="live-tag delayed" id="livetag" hidden><span class="dot"></span> Datos con retraso</span>
      </div>
      <div class="big-money xl" style="color: var(--c-hueso); margin-top:6px;">${money(s.saldo)}</div>
      <div class="row gap-2 mt-4">
        <button class="btn dark" style="background: rgba(245,236,221,0.14); color: var(--c-hueso); flex:1;" data-go="/invertir">Invertir</button>
        <button class="btn dark" style="background: rgba(245,236,221,0.14); color: var(--c-hueso); flex:1;" data-go="/enviar">Enviar</button>
      </div>
    </div>

    <div class="card mt-4" data-card-cartera>
      <div class="row between">
        <div>
          <div class="card-title">Tu cartera</div>
          <div class="big-money lg mt-1" id="carteraVal">${money(computeCarteraValue(s, {}))}</div>
        </div>
        <button class="btn text" data-go="/invertir/cartera" aria-label="Ver cartera">Ver →</button>
      </div>
      <div id="carteraDelta" class="delta mt-1 small"></div>
      <div class="mt-3" id="carteraChart">${growthChart(histVals.length ? histVals : [200,205,210,218,225], { labels: histLabels.length ? histLabels : [] })}</div>
      <p class="caption mt-2">Crecimiento desde tu primera siembra. Inviertes para el largo plazo.</p>
    </div>

    <div class="card warm mt-4">
      <div class="row between">
        <div>
          <div class="card-title">Tu constancia</div>
          <div class="row gap-2 mt-1" style="align-items:baseline;">
            <span class="serif" style="font-size:28px; color: var(--c-selva); font-weight:600;">${s.constancia.meses}</span>
            <span class="muted">meses seguidos</span>
          </div>
        </div>
        <div class="caption" style="max-width:180px; text-align:right;">
          Tres meses de constancia. Así, paso a paso, se construye un patrimonio.
        </div>
      </div>
    </div>

    <h2 class="mt-6" style="font-size:20px; color: var(--c-selva);">El camino</h2>
    <p class="muted small">Tu progreso, en pasos pequeños.</p>
    ${progressPath(s.milestones || {})}

    <h2 class="mt-6" style="font-size:20px; color: var(--c-selva);">Actividad reciente</h2>
    <div class="list mt-3">
      ${activity.length ? activity.map(renderActivityItem).join("") : `
        <div class="card tight muted small">Aún no hay actividad — empieza con tu primera siembra.</div>
      `}
    </div>

    <p class="disclaimer mt-6">Demo · Sin dinero real · Solo para uso interno.</p>
  `;

  return {
    html: view,
    async onMount(root) {
      // Hydrate live prices for the user's holdings → update cartera value + delta.
      if (!tickers.length) return;
      const quotes = await getQuotes(tickers);
      const total = computeCarteraValue(s, quotes);
      const cost = (s.cartera.holdings || []).reduce((sum, h) => sum + h.shares * h.costBasis, 0);
      const delta = total - cost;
      const dPct = cost ? (delta / cost) * 100 : 0;

      const cv = root.querySelector("#carteraVal");
      if (cv) cv.textContent = money(total);
      const dEl = root.querySelector("#carteraDelta");
      if (dEl) {
        const cls = delta >= 0 ? "gain" : "loss";
        const label = delta >= 0 ? "Ganancia" : "Baja";
        dEl.className = `delta mt-1 small ${cls}`;
        dEl.innerHTML = `<span class="arrow"></span> <strong>${label}</strong> · ${money(Math.abs(delta))} (${dPct.toFixed(2)}%)`;
      }
      const lt = root.querySelector("#livetag");
      if (lt && marketStatus() === "delayed") lt.hidden = false;
    },
  };
}

function computeCarteraValue(s, quotes) {
  return (s.cartera.holdings || []).reduce((sum, h) => {
    const px = quotes?.[h.ticker]?.c ?? h.costBasis;
    return sum + h.shares * px;
  }, 0);
}

function buildActivity(s) {
  const items = [];
  (s.remesas || []).slice(0, 3).forEach(r => items.push({
    type: "remesa",
    icon: "✈",
    titulo: `Remesa a ${r.recipient?.nombre || "tu familia"}`,
    sub: `${r.estado || "Enviada"} · ${relativeEs(r.fecha)}`,
    amount: `−${money(r.totalUsd ?? r.amountUsd ?? 0)}`,
    color: "var(--c-barro)",
  }));
  (s.cartera.holdings || []).slice(0, 2).forEach(h => items.push({
    type: "hold",
    icon: "🌱",
    titulo: `Sembraste en ${h.ticker}`,
    sub: `${h.shares.toFixed(4)} acciones`,
    amount: money(h.shares * h.costBasis),
    color: "var(--c-selva)",
  }));
  return items.slice(0, 4);
}

function renderActivityItem(it) {
  return `
    <div class="item" style="cursor:default;">
      <div class="leading" style="background: ${it.color}; color: var(--c-hueso); font-size:18px;">${it.icon}</div>
      <div class="main">
        <div class="title">${escapeHtml(it.titulo)}</div>
        <div class="sub">${escapeHtml(it.sub)}</div>
      </div>
      <div class="trailing">
        <div class="price money">${escapeHtml(it.amount)}</div>
      </div>
    </div>`;
}
