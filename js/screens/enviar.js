// Enviar (remittances) — to Honduras (USD → HNL). Transparent fee, two delivery methods,
// transaction tracking. Includes a non-pushy "redondeo" opt-in tied to investing.

import { html, escapeHtml, money, hnlMoney, relativeEs } from "../format.js";
import * as state from "../state.js";
import { getRate, getStatus as fxStatus } from "../api/fx.js";
import { REMITTANCE_DEFAULT_FEE_USD } from "../../config.js";
import { showToast } from "../components/toast.js";
import { celebrate } from "../components/confetti.js";
import { navigate } from "../app.js";

// In-memory draft for the in-progress send (preserved across the two routes).
let _draft = null;
function newDraftFor(recipient) {
  return {
    recipientId: recipient.id,
    recipient: { ...recipient },
    amountUsd: 100,
    feeUsd: REMITTANCE_DEFAULT_FEE_USD,
    metodo: recipient.metodo || "Depósito a cuenta",
    redondeo: false,
  };
}

export async function renderEnviar() {
  const s = state.get();
  const recipients = s.recipientesPredeterminados || [];
  const remesas = s.remesas || [];

  const view = html`
    <div class="row between mt-1">
      <h1 class="serif" style="font-size:26px; color: var(--c-selva);">Enviar</h1>
      <button class="btn text" id="addBtn">+ Nuevo</button>
    </div>
    <p class="muted small mt-1">Apoyo claro y honesto, sin comisiones escondidas.</p>

    <h2 class="mt-5" style="font-size:18px;">Tus seres queridos</h2>
    <div class="list mt-2" id="rList">
      ${recipients.map(r => recipientRow(r)).join("")}
    </div>

    <h2 class="mt-5" style="font-size:18px;">Historial</h2>
    <div class="list mt-2">
      ${remesas.length === 0 ? `<div class="card tight muted small">Aún no has enviado nada.</div>` : ""}
      ${remesas.map(r => `
        <div class="item" style="cursor:default;">
          <div class="leading" style="background: ${r.estado === "Entregado" ? "var(--c-triunfo)" : "var(--c-oro)"}; color: var(--c-hueso);">${r.estado === "Entregado" ? "✓" : "✈"}</div>
          <div class="main">
            <div class="title">A ${escapeHtml(r.recipient?.nombre || "")}</div>
            <div class="sub">${escapeHtml(r.estado || "")} · ${escapeHtml(relativeEs(r.fecha))}</div>
          </div>
          <div class="trailing">
            <div class="price money">${money(r.totalUsd ?? r.amountUsd)}</div>
            <div class="caption money">${hnlMoney(r.amountHnl ?? 0)}</div>
          </div>
        </div>
      `).join("")}
    </div>

    <p class="disclaimer mt-5">Demo · Sin dinero real. Tipo de cambio con posible retraso.</p>
  `;

  return {
    html: view,
    onMount(root) {
      root.querySelectorAll("[data-r]").forEach(b => {
        b.addEventListener("click", () => {
          const r = recipients.find(x => x.id === b.dataset.r);
          if (!r) return;
          _draft = newDraftFor(r);
          navigate("/enviar/confirmar");
        });
      });
      root.querySelector("#addBtn").addEventListener("click", () => {
        showToast("En la demo solo está Doña Marta. Pronto podrás agregar a más.");
      });
    },
  };
}

function recipientRow(r) {
  return `
    <button class="item" data-r="${escapeHtml(r.id)}">
      <div class="leading avatar-lg" style="width:44px; height:44px; font-size:18px;">${escapeHtml(r.inicial || (r.nombre?.[0] ?? "•"))}</div>
      <div class="main">
        <div class="title">${escapeHtml(r.nombre)} <span class="muted" style="font-weight:400;">· ${escapeHtml(r.relacion || "")}</span></div>
        <div class="sub">${escapeHtml(r.ciudad)}, ${escapeHtml(r.pais)} · ${escapeHtml(r.metodo || "")}</div>
      </div>
      <div class="trailing"><span class="caption">Enviar →</span></div>
    </button>
  `;
}

export async function renderEnviarConfirmar() {
  if (!_draft) { navigate("/enviar"); return { html: "" }; }
  const s = state.get();
  // Load FX
  const rate = await getRate("HNL");
  const fxIsDelayed = fxStatus() === "delayed";

  const view = html`
    <button class="btn text" id="backBtn" style="padding-left:0;">← Volver</button>

    <h1 class="serif mt-2" style="font-size:24px; color: var(--c-selva);">Enviar a ${escapeHtml(_draft.recipient.nombre)}</h1>
    <p class="muted small">${escapeHtml(_draft.recipient.ciudad)}, ${escapeHtml(_draft.recipient.pais)}</p>

    <div class="card warm mt-4 center-text">
      <div class="caption mb-2">¿Cuánto quieres enviar?</div>
      <div class="input-prefix" style="max-width:260px; margin:0 auto;">
        <span class="prefix">$</span>
        <input class="input money" id="amount" type="number" min="5" step="5" value="${_draft.amountUsd}" />
      </div>
      <div class="row gap-2 wrap mt-3" style="justify-content:center;">
        ${[50, 100, 200, 300].map(v => `<button class="chip outline" data-amt="${v}">$${v}</button>`).join("")}
      </div>
    </div>

    <div class="card mt-4">
      <div class="row between">
        <span class="caption">Tipo de cambio</span>
        <span class="money" id="rateLbl">1 USD = ${(rate || 0).toFixed(2)} HNL ${fxIsDelayed ? '<span class="chip outline" style="margin-left:6px; padding:2px 8px; font-size:11px;">con retraso</span>' : ""}</span>
      </div>
      <div class="row between mt-2">
        <span class="caption">Recibe en Lempiras</span>
        <span class="money" id="hnlOut" style="font-weight:600; color: var(--c-selva);"></span>
      </div>
      <div class="divider"></div>
      <div class="row between">
        <span class="caption">Comisión transparente</span>
        <span class="money">${money(_draft.feeUsd)}</span>
      </div>
      <div class="row between mt-2">
        <strong>Total que sale de tu cuenta</strong>
        <strong class="money" id="totalOut"></strong>
      </div>
    </div>

    <div class="card mt-4">
      <div class="card-title">¿Cómo lo recibe?</div>
      <div class="choices mt-3" id="metodos">
        ${["Depósito a cuenta", "Retiro en efectivo en punto autorizado"].map(m => `
          <button class="choice ${_draft.metodo === m ? "selected" : ""}" data-m="${escapeHtml(m)}">
            <span class="glyph" aria-hidden="true">${m.includes("efectivo") ? "💵" : "🏦"}</span>
            <span class="copy">
              <span class="title">${escapeHtml(m)}</span>
              <span class="sub">${m.includes("efectivo") ? "Llega en minutos al punto." : "Llega ese mismo día a la cuenta."}</span>
            </span>
          </button>
        `).join("")}
      </div>
    </div>

    <div class="row-toggle mt-3">
      <div>
        <div class="title">Redondear y sembrar la diferencia</div>
        <div class="desc">Redondea al próximo dólar; la diferencia se siembra en tu cartera.</div>
      </div>
      <button class="toggle ${_draft.redondeo ? "on" : ""}" id="redondoToggle" role="switch" aria-checked="${_draft.redondeo}" aria-label="Redondear al próximo dólar">
        <span class="knob"></span>
      </button>
    </div>

    <p class="caption mt-3">Fees bajos gracias a rieles modernos. Sin sorpresas.</p>

    <div class="sticky-foot mt-5">
      <button class="btn primary block" id="sendBtn">Enviar apoyo</button>
    </div>
  `;

  return {
    html: view,
    onMount(root) {
      const input = root.querySelector("#amount");
      const hnlOut = root.querySelector("#hnlOut");
      const totalOut = root.querySelector("#totalOut");
      const sendBtn = root.querySelector("#sendBtn");
      const redondoToggle = root.querySelector("#redondoToggle");

      function refresh() {
        const v = Math.max(0, Number(input.value) || 0);
        _draft.amountUsd = v;
        const hnl = v * rate;
        const total = v + _draft.feeUsd;
        hnlOut.textContent = hnlMoney(hnl);
        totalOut.textContent = money(total);
        sendBtn.disabled = v < 5 || total > state.get().saldo;
        sendBtn.textContent = total > state.get().saldo ? "Saldo insuficiente" : "Enviar apoyo";
      }
      input.addEventListener("input", refresh);
      root.querySelectorAll("[data-amt]").forEach(b => {
        b.addEventListener("click", () => { input.value = b.dataset.amt; refresh(); });
      });

      root.querySelectorAll("[data-m]").forEach(b => {
        b.addEventListener("click", () => {
          root.querySelectorAll("[data-m]").forEach(x => x.classList.remove("selected"));
          b.classList.add("selected");
          _draft.metodo = b.dataset.m;
        });
      });

      redondoToggle.addEventListener("click", () => {
        _draft.redondeo = !_draft.redondeo;
        redondoToggle.classList.toggle("on", _draft.redondeo);
        redondoToggle.setAttribute("aria-checked", String(_draft.redondeo));
      });

      root.querySelector("#backBtn").addEventListener("click", () => navigate("/enviar"));

      sendBtn.addEventListener("click", () => {
        const v = Number(input.value) || 0;
        const total = v + _draft.feeUsd;
        if (v < 5 || total > state.get().saldo) return;

        // Redondeo (opt-in): nudges a tiny amount to "investing" — we just keep the
        // tracked amount but, for the demo, route those cents to next-week buying
        // power by leaving them as cash. We surface the amount in the toast.
        const round = _draft.redondeo ? +(Math.ceil(v) - v).toFixed(2) : 0;
        const hnl = v * rate;
        const r = {
          id: "r_" + Date.now().toString(36),
          recipient: _draft.recipient,
          amountUsd: v,
          feeUsd: _draft.feeUsd,
          totalUsd: total,
          amountHnl: +hnl.toFixed(2),
          metodo: _draft.metodo,
          estado: "En camino",
          fecha: new Date().toISOString(),
        };
        state.addRemesa(r);
        celebrate({ count: 18, duration: 1200 });
        showToast(`Tu apoyo va en camino a casa.${round ? ` Redondeo: ${money(round)}.` : ""}`);
        _draft = null;

        // Simulate delivery a few seconds later
        setTimeout(() => state.setRemesaEntregada(r.id), 6000);
        setTimeout(() => navigate("/enviar"), 700);
      });

      refresh();
    },
  };
}
