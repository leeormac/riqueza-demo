// Invertir — explorar list, detail, comprar (fractional dollars), cartera.

import { html, escapeHtml, money, shares, riesgoChipClass } from "../format.js";
import * as state from "../state.js";
import { getQuote, getQuotes, syntheticSeries, getStatus as marketStatus } from "../api/market.js";
import { growthChart, sparkline } from "../components/chart.js";
import { celebrate } from "../components/confetti.js";
import { showToast } from "../components/toast.js";
import { navigate } from "../app.js";

let _tickersCache = null;
async function loadTickers() {
  if (_tickersCache) return _tickersCache;
  const r = await fetch("./data/tickers.json");
  _tickersCache = await r.json();
  return _tickersCache;
}

// =========== Explorar ===========
export async function renderInvertir() {
  const tickers = await loadTickers();
  const symbols = tickers.map(t => t.ticker);
  // Prime quotes (best-effort, with cache).
  const quotesPromise = getQuotes(symbols);

  const view = html`
    <div class="row between mt-1">
      <h1 class="serif" style="font-size:26px; color: var(--c-selva);">Invertir</h1>
      <button class="btn text" data-go="/invertir/cartera">Mi cartera →</button>
    </div>
    <p class="muted small mt-1">Inviertes para el largo plazo. Sin prisa.</p>

    <div class="row between mt-3">
      <span class="live-tag" id="livetag"><span class="dot"></span> Datos en vivo</span>
    </div>

    <div class="card warm mt-3" style="padding: 14px 16px;">
      <p class="small" style="color: var(--c-selva);"><strong>Riqueza se enfoca en inversiones de largo plazo.</strong> Por eso te mostramos fondos diversificados y empresas estables, no apuestas.</p>
    </div>

    <h2 class="mt-5" style="font-size:18px;">Fondos diversificados (ETFs)</h2>
    <div class="list mt-2" id="etfList">
      ${tickers.filter(t => t.tipo === "ETF").map(t => tickerRow(t)).join("")}
    </div>

    <h2 class="mt-5" style="font-size:18px;">Acciones de empresas grandes</h2>
    <p class="caption">Una acción individual se mueve más que un fondo. Mejor en pedacitos pequeños, como acompañamiento.</p>
    <div class="list mt-2" id="stockList">
      ${tickers.filter(t => t.tipo === "Acción").map(t => tickerRow(t)).join("")}
    </div>

    <p class="disclaimer mt-6">Datos del mercado con posible retraso · No es asesoría financiera.</p>
  `;

  return {
    html: view,
    async onMount(root) {
      // Navigate to detail on row click
      root.querySelectorAll("[data-ticker]").forEach(el => {
        el.addEventListener("click", () => navigate(`/invertir/${el.dataset.ticker}`));
      });

      // Hydrate prices + sparklines
      const quotes = await quotesPromise;
      Object.entries(quotes).forEach(([sym, q], idx) => {
        const row = root.querySelector(`[data-ticker="${sym}"]`);
        if (!row) return;
        const priceEl = row.querySelector(".price");
        const deltaEl = row.querySelector(".delta-mini");
        const sparkEl = row.querySelector(".spark");
        if (priceEl) priceEl.textContent = money(q.c);
        if (deltaEl) {
          const up = q.d >= 0;
          deltaEl.innerHTML = `${up ? "▲" : "▼"} ${money(Math.abs(q.d))} (${(q.dp ?? 0).toFixed(2)}%)`;
          deltaEl.style.color = up ? "var(--c-triunfo)" : "var(--c-barro)";
        }
        if (sparkEl) sparkEl.innerHTML = sparkline(syntheticSeries(q.c, 24, 0.014, idx + 7), { w: 78, h: 28 });
      });
      const lt = root.querySelector("#livetag");
      if (lt && marketStatus() === "delayed") {
        lt.classList.add("delayed");
        lt.innerHTML = `<span class="dot"></span> Datos con retraso`;
      }
    },
  };
}

function tickerRow(t) {
  return `
    <button class="item" data-ticker="${t.ticker}">
      <div class="leading" style="background:${t.colorTag}; color: var(--c-hueso);">${t.ticker.slice(0, 2)}</div>
      <div class="main">
        <div class="title">${escapeHtml(t.ticker)} <span class="muted" style="font-weight:400;">· ${escapeHtml(t.nombre)}</span></div>
        <div class="sub">
          <span class="chip ${riesgoChipClass(t.riesgo)}" style="padding:2px 8px; font-size:11px;">Riesgo ${escapeHtml(t.riesgo)}</span>
        </div>
      </div>
      <div class="trailing">
        <div class="price money">$—</div>
        <div class="delta-mini" style="font-size:12px;"></div>
        <div class="spark mt-1"></div>
      </div>
    </button>
  `;
}

// =========== Detail ===========
export async function renderTickerDetail({ ticker }) {
  ticker = String(ticker).toUpperCase();
  const tickers = await loadTickers();
  const t = tickers.find(x => x.ticker === ticker);
  if (!t) { navigate("/invertir"); return { html: "" }; }

  const s = state.get();
  const perfil = s.perfil?.tipo || "Moderado";

  const adviceMap = {
    Conservador: t.riesgo === "bajo"
      ? `Encaja bien con tu perfil <strong>Conservador</strong>. Buen anclaje para tu cartera.`
      : (t.riesgo === "medio"
          ? `Para tu perfil <strong>Conservador</strong>, mejor en pequeñas porciones. Las bajadas pueden sentirse.`
          : `Para tu perfil <strong>Conservador</strong>, sería en porciones pequeñas. Si te incomodan las bajadas, considera primero un ETF amplio.`),
    Moderado: t.riesgo === "bajo"
      ? `Para tu perfil <strong>Moderado</strong>, le da calma a la cartera, sobre todo en momentos difíciles.`
      : (t.riesgo === "medio"
          ? `Encaja bien con tu perfil <strong>Moderado</strong>.`
          : `Para tu perfil <strong>Moderado</strong>, mejor en una porción pequeña como acompañamiento.`),
    "Crecimiento (largo plazo)": t.riesgo === "bajo"
      ? `Para tu perfil <strong>Crecimiento</strong>, sirve para suavizar bajadas. No esperes mucho movimiento.`
      : `Para tu perfil <strong>Crecimiento</strong>, encaja con tu horizonte de largo plazo.`,
  };
  const advice = adviceMap[perfil] || "Encaja como parte de una cartera diversificada.";

  const view = html`
    <button class="btn text" id="backBtn" style="padding-left:0;">← Volver</button>

    <div class="row between mt-2" style="align-items:flex-start;">
      <div>
        <div class="eyebrow">${escapeHtml(t.tipo)} · ${escapeHtml(t.clase)}</div>
        <h1 class="serif" style="font-size:28px; color: var(--c-selva); margin-top:2px;">${escapeHtml(t.ticker)}</h1>
        <div class="muted">${escapeHtml(t.nombre)}</div>
      </div>
      <span class="chip ${riesgoChipClass(t.riesgo)}">Riesgo ${escapeHtml(t.riesgo)}</span>
    </div>

    <div class="card mt-4">
      <div class="row between">
        <div>
          <div class="caption">Precio actual</div>
          <div class="big-money lg" id="px">$—</div>
        </div>
        <div style="text-align:right;">
          <div class="caption">Cambio del día</div>
          <div id="dlt" class="delta small"><span class="arrow"></span><span>—</span></div>
        </div>
      </div>
      <div class="mt-3" id="chartHost">${growthChart([1,1,1,1,1])}</div>
      <p class="caption mt-2">Crecimiento reciente (vista calmada, no es predicción).</p>
    </div>

    <div class="card mt-4">
      <div class="card-title">¿Qué es esto?</div>
      <p class="small mt-2">${escapeHtml(t.descripcion)}</p>
    </div>

    <div class="card warm mt-3">
      <div class="card-title" style="color: var(--c-selva);">¿Es adecuado para ti?</div>
      <p class="small mt-2">${advice}</p>
    </div>

    <p class="disclaimer mt-4">Datos del mercado con posible retraso · No es asesoría financiera.</p>

    <div class="sticky-foot mt-6">
      <button class="btn primary block" id="buyBtn">Invertir en ${escapeHtml(t.ticker)}</button>
    </div>
  `;

  return {
    html: view,
    async onMount(root) {
      root.querySelector("#backBtn").addEventListener("click", () => navigate("/invertir"));
      root.querySelector("#buyBtn").addEventListener("click", () => navigate(`/invertir/${t.ticker}/comprar`));
      const q = await getQuote(t.ticker);
      root.querySelector("#px").textContent = money(q.c);
      const dlt = root.querySelector("#dlt");
      const up = q.d >= 0;
      dlt.className = `delta small ${up ? "gain" : "loss"}`;
      dlt.innerHTML = `<span class="arrow"></span><span><strong>${up ? "Subió" : "Bajó"}</strong> ${money(Math.abs(q.d))} (${(q.dp ?? 0).toFixed(2)}%)</span>`;
      const series = syntheticSeries(q.c, 30, 0.014, t.ticker.charCodeAt(0));
      root.querySelector("#chartHost").innerHTML = growthChart(series, { labels: ["−30d", "−15d", "Hoy"] });
    },
  };
}

// =========== Comprar (fractional) ===========
export async function renderComprar({ ticker }) {
  ticker = String(ticker).toUpperCase();
  const tickers = await loadTickers();
  const t = tickers.find(x => x.ticker === ticker);
  if (!t) { navigate("/invertir"); return { html: "" }; }
  const s = state.get();
  const saldo = s.saldo;

  const view = html`
    <button class="btn text" id="backBtn" style="padding-left:0;">← Volver</button>

    <h1 class="serif mt-2" style="font-size:24px; color: var(--c-selva);">Invertir en ${escapeHtml(t.ticker)}</h1>
    <p class="muted small">Disponible: <span class="money" id="saldoLbl">${money(saldo)}</span></p>

    <div class="card warm mt-4 center-text">
      <div class="caption mb-2">¿Cuánto quieres sembrar?</div>
      <div class="input-prefix" style="max-width:260px; margin:0 auto;">
        <span class="prefix">$</span>
        <input class="input money" id="amount" type="number" min="1" step="1" inputmode="decimal" value="50" />
      </div>
      <div class="row gap-2 wrap mt-3" style="justify-content:center;">
        ${[25, 50, 100, 250].map(v => `<button class="chip outline" data-amt="${v}">$${v}</button>`).join("")}
      </div>
    </div>

    <div class="card mt-4">
      <div class="row between">
        <span class="caption">Precio por acción</span>
        <span class="money" id="pricePer">$—</span>
      </div>
      <div class="row between mt-2">
        <span class="caption">Te tocan aprox.</span>
        <span class="money" id="sharesOut">— acciones</span>
      </div>
      <div class="row between mt-2">
        <span class="caption">Comisión</span>
        <span class="money" style="color: var(--c-triunfo); font-weight:600;">Sin comisión</span>
      </div>
      <div class="divider"></div>
      <div class="row between">
        <strong>Total</strong>
        <strong class="money" id="totalOut">$0.00</strong>
      </div>
    </div>

    <p class="serif-quote mt-4 small" style="font-style:italic; color: var(--c-selva);">
      Inviertes para el largo plazo. Sin prisa.
    </p>

    <p class="disclaimer mt-4">Demo · Sin dinero real. Datos con posible retraso.</p>

    <div class="sticky-foot mt-5 stack gap-2">
      <button class="btn primary block" id="confirmBtn" disabled>Confirmar inversión</button>
      <p id="errLine" class="caption center-text" style="color: var(--c-barro); min-height:14px;"></p>
    </div>
  `;

  return {
    html: view,
    async onMount(root) {
      const q = await getQuote(t.ticker);
      const price = q.c || 1;
      root.querySelector("#pricePer").textContent = money(price);

      const input = root.querySelector("#amount");
      const sharesOut = root.querySelector("#sharesOut");
      const totalOut = root.querySelector("#totalOut");
      const confirm = root.querySelector("#confirmBtn");
      const err = root.querySelector("#errLine");

      function refresh() {
        const v = Math.max(0, Number(input.value) || 0);
        const sh = price ? v / price : 0;
        sharesOut.textContent = `${shares(sh)} acciones`;
        totalOut.textContent = money(v);
        const tooBig = v > state.get().saldo;
        confirm.disabled = v <= 0 || tooBig;
        err.textContent = tooBig ? "Te falta saldo. Fondea más o baja la cantidad." : "";
      }
      input.addEventListener("input", refresh);
      root.querySelectorAll("[data-amt]").forEach(b => {
        b.addEventListener("click", () => { input.value = b.dataset.amt; refresh(); });
      });
      refresh();

      root.querySelector("#backBtn").addEventListener("click", () => navigate(`/invertir/${t.ticker}`));

      confirm.addEventListener("click", () => {
        const v = Number(input.value) || 0;
        if (v <= 0 || v > state.get().saldo) return;
        state.recordHoldingPurchase({ ticker: t.ticker, dollars: v, price });
        // Celebrate first-ever investment milestone
        const wasFirst = (state.get().cartera.holdings || []).length === 1;
        if (wasFirst) celebrate({ count: 22 });
        showToast(`Sembraste ${money(v)} en ${t.ticker}.`);
        setTimeout(() => navigate("/invertir/cartera"), 600);
      });
    },
  };
}

// =========== Cartera ===========
export async function renderCartera() {
  const s = state.get();
  const holdings = s.cartera.holdings || [];
  const tickers = await loadTickers();

  const view = html`
    <button class="btn text" id="backBtn" style="padding-left:0;">← Volver</button>
    <h1 class="serif mt-2" style="font-size:26px; color: var(--c-selva);">Tu cartera</h1>
    <p class="muted small">Lo que has sembrado, en una vista.</p>

    <div class="card dark mt-4">
      <span class="caption" style="color: rgba(245,236,221,0.75);">Valor total</span>
      <div class="big-money xl" style="color: var(--c-hueso); margin-top:6px;" id="totalVal">${money(0)}</div>
      <div id="totalDelta" class="delta mt-1 small"></div>
      <div class="mt-3" id="historyChart">${growthChart((s.cartera.history || []).map(h => h.valor), { labels: (s.cartera.history || []).map(h => h.mes) })}</div>
    </div>

    <h2 class="mt-5" style="font-size:18px;">Tus inversiones</h2>
    ${holdings.length === 0 ? `
      <div class="card tight mt-2 muted small">Aún no tienes inversiones. Empieza con cualquier monto desde Invertir.</div>
    ` : `
      <div class="list mt-2" id="holdingList">
        ${holdings.map(h => holdingRow(h, tickers.find(t => t.ticker === h.ticker))).join("")}
      </div>
    `}

    <p class="disclaimer mt-5">Datos del mercado con posible retraso · No es asesoría financiera.</p>

    <div class="sticky-foot mt-5">
      <button class="btn primary block" data-go="/invertir">Seguir sembrando</button>
    </div>
  `;

  return {
    html: view,
    async onMount(root) {
      root.querySelector("#backBtn").addEventListener("click", () => navigate("/invertir"));
      if (!holdings.length) return;
      const quotes = await getQuotes(holdings.map(h => h.ticker));
      let total = 0; let cost = 0;
      holdings.forEach(h => {
        const px = quotes[h.ticker]?.c ?? h.costBasis;
        const value = h.shares * px;
        total += value; cost += h.shares * h.costBasis;
        const row = root.querySelector(`[data-h="${h.ticker}"]`);
        if (row) {
          row.querySelector(".price").textContent = money(value);
          const delta = value - h.shares * h.costBasis;
          const dPct = h.costBasis ? (delta / (h.shares * h.costBasis)) * 100 : 0;
          const up = delta >= 0;
          const d = row.querySelector(".delta-mini");
          if (d) {
            d.textContent = `${up ? "▲ Ganancia" : "▼ Baja"} ${money(Math.abs(delta))} (${dPct.toFixed(2)}%)`;
            d.style.color = up ? "var(--c-triunfo)" : "var(--c-barro)";
          }
        }
      });
      root.querySelector("#totalVal").textContent = money(total);
      const delta = total - cost;
      const dPct = cost ? (delta / cost) * 100 : 0;
      const up = delta >= 0;
      const totalDelta = root.querySelector("#totalDelta");
      totalDelta.className = `delta mt-1 small ${up ? "gain" : "loss"}`;
      totalDelta.style.color = "var(--c-hueso)";
      totalDelta.innerHTML = `<span class="arrow"></span><span><strong>${up ? "Ganancia" : "Baja"}</strong> · ${money(Math.abs(delta))} (${dPct.toFixed(2)}%)</span>`;
    },
  };
}

function holdingRow(h, meta) {
  const color = meta?.colorTag || "#1E4D3A";
  const name = meta?.nombre || h.ticker;
  return `
    <div class="item" data-h="${h.ticker}" style="cursor:default;">
      <div class="leading" style="background:${color}; color: var(--c-hueso);">${escapeHtml(h.ticker.slice(0, 2))}</div>
      <div class="main">
        <div class="title">${escapeHtml(h.ticker)} <span class="muted" style="font-weight:400;">· ${escapeHtml(name)}</span></div>
        <div class="sub">${shares(h.shares)} acciones · costo prom. ${money(h.costBasis)}</div>
      </div>
      <div class="trailing">
        <div class="price money">${money(h.shares * h.costBasis)}</div>
        <div class="delta-mini" style="font-size:12px;"></div>
      </div>
    </div>`;
}
