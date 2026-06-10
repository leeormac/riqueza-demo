// "El camino" — visible milestone progress used on Inicio & Perfil.

import { html, escapeHtml } from "../format.js";

const STEPS = [
  { id: "onboardingHecho",   titulo: "Diste el primer paso",       desc: "Completaste tu plan inicial." },
  { id: "primeraInversion",  titulo: "Sembraste tu primera semilla", desc: "Hiciste tu primera inversión." },
  { id: "primeraLeccion",    titulo: "Aprendiste algo nuevo",      desc: "Terminaste tu primera lección." },
  { id: "tresMeses",         titulo: "Tres meses de constancia",   desc: "Así, paso a paso, se construye un patrimonio." },
  { id: "primeraRemesa",     titulo: "Apoyaste a los tuyos",       desc: "Mandaste tu primera remesa por Riqueza." },
  { id: "tarjetaActivada",   titulo: "Tu cashback siembra solo",   desc: "Activaste la tarjeta Riqueza." },
];

export function progressPath(milestones) {
  // Find the first "not done" → that's "current"; the rest after it are "pending".
  let currentSet = false;
  return html`
    <div class="camino">
      ${STEPS.map((step, idx) => {
        const done = !!milestones[step.id];
        let cls = "";
        if (done) cls = "done";
        else if (!currentSet) { cls = "current"; currentSet = true; }
        return `
          <div class="camino-step ${cls}">
            <div class="stem"></div>
            <div class="node">${done ? checkSvg() : (idx + 1)}</div>
            <div class="body">
              <div class="title">${escapeHtml(step.titulo)}</div>
              <div class="desc">${escapeHtml(step.desc)}</div>
            </div>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

function checkSvg() {
  return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
}
