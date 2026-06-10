// Fondear — transfer simulated USD from linked bank into Riqueza cash balance.
// On finish, kicks off the post-onboarding seed (Tony) and lands on Inicio.

import { html, escapeHtml, money } from "../format.js";
import * as state from "../state.js";
import { navigate } from "../app.js";
import { celebrate } from "../components/confetti.js";

const SUGGESTED = [50, 100, 250, 500];

let amount = 100;
let stage = "form"; // form | confirming | done

export function renderFondear() {
  if (location.hash === "#/fondear" && !sessionStorage.getItem("riqueza_fund_inflight")) {
    stage = "form";
    amount = state.get().perfil?.aporteMensual || 100;
  }
  const banco = state.get().banco || {};

  let inner;
  if (stage === "form") inner = formStage(banco);
  else if (stage === "confirming") inner = confirmingStage();
  else inner = doneStage(banco);

  const view = html`
    <button class="btn text" id="backBtn" style="padding-left:0;">Atrás</button>
    <div class="eyebrow mt-3">Paso 3 de 3</div>
    ${inner}
  `;

  return {
    html: view,
    onMount(root) {
      root.querySelector("#backBtn").addEventListener("click", () => {
        if (stage === "form") navigate("/conectar-banco");
        else { stage = "form"; sessionStorage.removeItem("riqueza_fund_inflight"); rerender(); }
      });

      if (stage === "form") {
        const input = root.querySelector("#amount");
        const display = root.querySelector("#amountDisplay");
        function refreshAmount(v) {
          v = Math.max(1, Math.min(10000, Math.round(Number(v) || 0)));
          amount = v;
          if (display) display.textContent = money(v).replace(/\.00$/, "");
          root.querySelectorAll("[data-amt]").forEach(b => b.classList.toggle("selected", Number(b.dataset.amt) === v));
        }
        refreshAmount(amount);

        input.addEventListener("input", (e) => refreshAmount(e.target.value));
        root.querySelectorAll("[data-amt]").forEach(btn => {
          btn.addEventListener("click", () => {
            const v = Number(btn.dataset.amt);
            input.value = v;
            refreshAmount(v);
          });
        });

        root.querySelector("#sendBtn").addEventListener("click", () => {
          stage = "confirming";
          sessionStorage.setItem("riqueza_fund_inflight", "1");
          rerender();
          setTimeout(async () => {
            // Seed Tony's full demo state (cash, holdings, streak, recipient, etc.)
            // and add the just-funded amount on top.
            await state.seedTony();
            state.addCash(amount);
            stage = "done";
            // Flag stays set so the rerender doesn't reset stage back to "form".
            // It clears when the user clicks into Riqueza below.
            rerender();
          }, 1400);
        });
      } else if (stage === "done") {
        root.querySelector("#sigueBtn").addEventListener("click", () => {
          sessionStorage.removeItem("riqueza_fund_inflight");
          navigate("/inicio");
          // Small celebration for finishing onboarding
          setTimeout(() => celebrate({ count: 22, duration: 1400 }), 280);
        });
      }
    },
  };

  function rerender() {
    const root = document.getElementById("viewRoot");
    if (!root) return;
    const next = renderFondear();
    root.innerHTML = `<div class="view">${next.html}</div>`;
    next.onMount(document.getElementById("viewRoot"));
  }
}

function formStage(banco) {
  return html`
    <h1 class="mt-3" style="font-size:28px; color: var(--c-selva);">Fondea tu cuenta</h1>
    <p class="muted mt-2 small">Empieza con lo que se sienta cómodo. Puedes sumar más cuando quieras.</p>

    <div class="card warm mt-5 center-text">
      <div class="caption mb-2">Cantidad a transferir</div>
      <div id="amountDisplay" class="big-money xl" style="color: var(--c-selva);">$100</div>
      <input type="range" id="amount" min="10" max="1000" step="10" value="${amount}" style="
        width:100%; margin-top: 12px; accent-color: var(--c-selva);
      " />
      <div class="row gap-2 wrap mt-3" style="justify-content:center;">
        ${SUGGESTED.map(v => `<button class="chip outline" data-amt="${v}">${money(v).replace(/\.00$/,"")}</button>`).join("")}
      </div>
    </div>

    <div class="card mt-4">
      <div class="row between">
        <div>
          <div class="caption">Desde</div>
          <div style="font-weight:600;">${escapeHtml(banco?.nombre || "Tu banco")} · ${escapeHtml(banco?.ultimos4 || "----")}</div>
        </div>
        <div style="text-align:right;">
          <div class="caption">A</div>
          <div style="font-weight:600; color: var(--c-selva);">Riqueza</div>
        </div>
      </div>
      <div class="divider"></div>
      <div class="row between small">
        <span class="muted">Comisión</span>
        <span class="money" style="color: var(--c-triunfo); font-weight:600;">Sin comisión</span>
      </div>
      <div class="row between small mt-2">
        <span class="muted">Llegada estimada</span>
        <span>1–3 días hábiles</span>
      </div>
    </div>

    <p class="caption mt-4">Demo · Sin dinero real · Solo para uso interno.</p>

    <div class="sticky-foot mt-6">
      <button class="btn primary block" id="sendBtn">Transferir <span id="sendLabel"></span></button>
    </div>
  `;
}

function confirmingStage() {
  return html`
    <div class="stack center-text gap-3 mt-7" style="align-items:center;">
      <div style="
        width:48px; height:48px; border-radius:50%;
        border:3px solid var(--c-niebla);
        border-top-color: var(--c-selva);
        animation: spin 1.1s linear infinite;
      "></div>
      <h2 style="font-size:22px; color: var(--c-selva);">Confirmando tu transferencia…</h2>
      <p class="muted small">Conexión segura con tu banco.</p>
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
      <h1 style="font-size:26px; color: var(--c-selva);">¡Listo!</h1>
      <p class="muted">Tu transferencia llega en 1–3 días hábiles.</p>
      <p class="serif-quote mt-3" style="font-style:italic; color: var(--c-barro);">Tu futuro, sembrado hoy.</p>
    </div>

    <div class="sticky-foot mt-6">
      <button class="btn primary block" id="sigueBtn">Entrar a Riqueza</button>
    </div>
  `;
}
