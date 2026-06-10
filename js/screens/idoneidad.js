// Idoneidad — 5 plain-Spanish questions. State persists between question pages.

import { html, escapeHtml } from "../format.js";
import * as state from "../state.js";
import { navigate } from "../app.js";

const QUESTIONS = [
  {
    key: "objetivo",
    pregunta: "¿Para qué quieres invertir?",
    helper: "No hay respuesta perfecta — empieza por lo que más te late.",
    opciones: [
      { id: "familia", titulo: "Para mi familia", sub: "Apoyar a los míos, hoy y a futuro." },
      { id: "casa",    titulo: "Comprar casa",     sub: "Preparar enganche y crédito." },
      { id: "retiro",  titulo: "Para mi retiro",   sub: "Que el tiempo me dé tranquilidad." },
      { id: "educacion", titulo: "Estudios",       sub: "Pagar escuela para mí o mis hijos." },
    ],
  },
  {
    key: "horizonte",
    pregunta: "¿En cuántos años necesitarías ese dinero?",
    helper: "Mientras más tiempo, más trabaja el interés compuesto a tu favor.",
    opciones: [
      { id: "corto",  titulo: "1 a 3 años",  sub: "Pronto, mejor algo más seguro." },
      { id: "medio",  titulo: "4 a 9 años",  sub: "Mediano plazo." },
      { id: "largo",  titulo: "10 años o más", sub: "Largo plazo — la paciencia paga." },
    ],
  },
  {
    key: "tolerancia",
    pregunta: "Si tu inversión bajara 15% en un mes, ¿qué harías?",
    helper: "Las bajadas pasan. Lo importante es cómo reaccionas tú.",
    opciones: [
      { id: "vender",   titulo: "Vendería para no perder más", sub: "Prefiero la calma." },
      { id: "esperar",  titulo: "Esperaría y aguantaría",      sub: "Sé que el mercado se mueve." },
      { id: "comprar",  titulo: "Pondría un poquito más",      sub: "Aprovecho los precios bajos." },
    ],
  },
  {
    key: "aporteMensual",
    pregunta: "¿Cuánto podrías sembrar al mes, con calma?",
    helper: "Mejor poquito constante que mucho una vez. Puedes cambiarlo cuando quieras.",
    opciones: [
      { id: "25",  titulo: "$25 al mes",  sub: "Un buen comienzo." },
      { id: "100", titulo: "$100 al mes", sub: "Suma rápido." },
      { id: "200", titulo: "$200 al mes", sub: "Un compromiso firme." },
      { id: "500", titulo: "$500 al mes", sub: "Estás listo para más." },
    ],
  },
  {
    key: "experiencia",
    pregunta: "¿Has invertido antes?",
    helper: "Aunque sea tu primera vez, vamos paso a paso.",
    opciones: [
      { id: "nunca",      titulo: "Nunca",         sub: "Estoy empezando de cero." },
      { id: "poco",       titulo: "Un poquito",    sub: "Algo de 401k, ahorro." },
      { id: "experiencia",titulo: "Tengo experiencia", sub: "Ya tengo cartera propia." },
    ],
  },
];

function getStep() {
  const m = location.hash.match(/idoneidad\/(\d+)/);
  return m ? Math.max(1, Math.min(QUESTIONS.length, parseInt(m[1], 10))) : 1;
}

export function renderIdoneidad() {
  const stepIdx = getStep() - 1;
  const q = QUESTIONS[stepIdx];
  const draft = state.get().onboardingDraft || {};
  const current = draft[q.key];

  const pips = QUESTIONS.map((_, i) => {
    if (i < stepIdx) return `<div class="pip done"></div>`;
    if (i === stepIdx) return `<div class="pip current"></div>`;
    return `<div class="pip"></div>`;
  }).join("");

  const view = html`
    <button class="btn text" id="backBtn" aria-label="Volver" style="padding-left:0;">${stepIdx === 0 ? "Cancelar" : "Atrás"}</button>

    <div class="steps mt-3">${pips}</div>

    <h1 class="mt-3" style="font-size:26px; color: var(--c-selva);">${escapeHtml(q.pregunta)}</h1>
    <p class="muted mt-2 small">${escapeHtml(q.helper)}</p>

    <div class="choices mt-5">
      ${q.opciones.map(op => `
        <button class="choice ${current === op.id ? "selected" : ""}" data-choice="${escapeHtml(op.id)}">
          <span class="glyph" aria-hidden="true">${glyphFor(q.key, op.id)}</span>
          <span class="copy">
            <span class="title">${escapeHtml(op.titulo)}</span>
            <span class="sub">${escapeHtml(op.sub)}</span>
          </span>
        </button>
      `).join("")}
    </div>

    <div class="sticky-foot mt-6">
      <button class="btn primary block" id="nextBtn" ${current ? "" : "disabled"}>
        ${stepIdx === QUESTIONS.length - 1 ? "Ver mi perfil" : "Continuar"}
      </button>
    </div>
  `;

  return {
    html: view,
    onMount(root) {
      root.querySelectorAll("[data-choice]").forEach(btn => {
        btn.addEventListener("click", () => {
          const val = btn.dataset.choice;
          state.update((s) => {
            s.onboardingDraft = { ...s.onboardingDraft, [q.key]: q.key === "aporteMensual" ? parseInt(val, 10) : val };
          });
          // Slight micro-confirmation: select then advance after a beat
          root.querySelectorAll(".choice").forEach(c => c.classList.remove("selected"));
          btn.classList.add("selected");
          const next = root.querySelector("#nextBtn");
          if (next) next.disabled = false;
        });
      });

      root.querySelector("#nextBtn").addEventListener("click", () => {
        if (stepIdx === QUESTIONS.length - 1) {
          navigate("/idoneidad/resultado");
        } else {
          location.hash = `#/idoneidad/${stepIdx + 2}`;
        }
      });

      root.querySelector("#backBtn").addEventListener("click", () => {
        if (stepIdx === 0) navigate("/bienvenida");
        else location.hash = `#/idoneidad/${stepIdx}`;
      });
    },
  };
}

function glyphFor(key, id) {
  const G = {
    objetivo:    { familia: "👨‍👩‍👧", casa: "🏡", retiro: "🌅", educacion: "📚" },
    horizonte:   { corto: "🌱", medio: "🌳", largo: "🌲" },
    tolerancia:  { vender: "🤲", esperar: "🧘", comprar: "🌧️" },
    aporteMensual: { "25": "•", "100": "••", "200": "•••", "500": "••••" },
    experiencia: { nunca: "✨", poco: "🌿", experiencia: "🪴" },
  };
  return G[key]?.[id] ?? "•";
}
