// Perfil / Ajustes — Tony's info, logros, demo disclaimer, reset action.

import { html, escapeHtml, dateLong } from "../format.js";
import * as state from "../state.js";
import { progressPath } from "../components/progressPath.js";
import { showSheet, closeSheet } from "../components/sheet.js";
import { navigate } from "../app.js";

export function renderPerfil() {
  const s = state.get();
  const u = s.user || {};
  const logros = s.logros || [];

  const view = html`
    <button class="btn text" id="backBtn" style="padding-left:0;">← Volver</button>

    <div class="row gap-3 mt-3" style="align-items:center;">
      <div class="avatar-lg">${escapeHtml(u.inicial || (u.nombre?.[0] ?? "T"))}</div>
      <div>
        <h1 class="serif" style="font-size:24px; color: var(--c-selva);">${escapeHtml(u.nombreCompleto || u.nombre || "Tu nombre")}</h1>
        <p class="muted small">${escapeHtml(u.ciudad || "—")} · ${escapeHtml(u.ocupacion || "")}</p>
      </div>
    </div>

    <div class="card mt-4">
      <div class="card-title">Tu perfil de inversionista</div>
      <p class="mt-2"><strong style="color: var(--c-selva);">${escapeHtml(s.perfil?.tipo || "—")}</strong></p>
      <p class="small muted mt-1">Objetivo: ${escapeHtml(s.perfil?.objetivo || "—")} · Horizonte: ${escapeHtml(s.perfil?.horizonte || "—")}</p>
    </div>

    <div class="card mt-3">
      <div class="card-title">Banco vinculado</div>
      <p class="mt-2">${escapeHtml(s.banco?.nombre || "Sin vincular")}${s.banco?.ultimos4 ? " · termina en " + escapeHtml(s.banco.ultimos4) : ""}</p>
    </div>

    <h2 class="mt-5" style="font-size:18px;">Tus logros</h2>
    <div class="list mt-2">
      ${logros.length === 0 ? `<div class="card tight muted small">Aún no tienes logros.</div>` : ""}
      ${logros.map(l => `
        <div class="logro">
          <div class="medal">🏅</div>
          <div class="meta">
            <div class="title">${escapeHtml(l.titulo)}</div>
            <div class="desc">${escapeHtml(l.desc)}${l.fecha ? " · " + escapeHtml(dateLong(l.fecha)) : ""}</div>
          </div>
        </div>
      `).join("")}
    </div>

    <h2 class="mt-5" style="font-size:18px;">El camino</h2>
    ${progressPath(s.milestones || {})}

    <h2 class="mt-5" style="font-size:18px;">Ajustes de la demo</h2>
    <div class="list mt-2">
      <button class="item" id="resetBtn" style="border-color: var(--c-barro-soft);">
        <div class="leading" style="background: rgba(191,86,56,0.18); color: var(--c-barro);">↺</div>
        <div class="main">
          <div class="title">Reiniciar demo</div>
          <div class="sub">Borra el progreso y vuelve a la bienvenida.</div>
        </div>
      </button>
    </div>

    <p class="disclaimer mt-5">Demo · Sin dinero real · Solo para uso interno.<br/>Esta versión es una vista previa para el equipo, antes de producción.</p>
  `;

  return {
    html: view,
    onMount(root) {
      root.querySelector("#backBtn").addEventListener("click", () => navigate("/inicio"));
      root.querySelector("#resetBtn").addEventListener("click", () => {
        showSheet({
          centered: true,
          ariaLabel: "Confirmar reinicio",
          html: `
            <h2 class="serif" style="font-size:22px; color: var(--c-selva);">¿Reiniciar la demo?</h2>
            <p class="small mt-2">Volverás a la bienvenida y se borrará el progreso (saldo, cartera, lecciones, remesas).</p>
            <div class="stack gap-2 mt-4">
              <button class="btn primary block" id="resetYes">Sí, reiniciar</button>
              <button class="btn text block" id="resetNo">No, regresar</button>
            </div>
          `,
        });
        document.getElementById("resetYes")?.addEventListener("click", () => {
          sessionStorage.removeItem("riqueza_bank_inflight");
          sessionStorage.removeItem("riqueza_fund_inflight");
          sessionStorage.removeItem("riqueza_tarjeta_seeded");
          state.reset();
          closeSheet();
          navigate("/bienvenida");
        });
        document.getElementById("resetNo")?.addEventListener("click", () => closeSheet());
      });
    },
  };
}
