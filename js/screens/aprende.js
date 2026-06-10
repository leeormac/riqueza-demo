// Aprende — library + lesson detail with video, text, comprehension check, logro unlock.

import { html, escapeHtml } from "../format.js";
import * as state from "../state.js";
import { videoPlayer, attachVideoPlayers } from "../components/videoPlayer.js";
import { celebrate } from "../components/confetti.js";
import { showSheet, closeSheet } from "../components/sheet.js";
import { navigate } from "../app.js";

let _lessons = null;
async function loadLessons() {
  if (_lessons) return _lessons;
  const r = await fetch("./data/lessons.json");
  _lessons = await r.json();
  return _lessons;
}

export async function renderAprende() {
  const lessons = await loadLessons();
  const completed = new Set(state.get().lecciones?.completadas || []);

  const view = html`
    <div class="row between mt-1">
      <h1 class="serif" style="font-size:26px; color: var(--c-selva);">Aprende</h1>
      <span class="chip outline">${completed.size}/${lessons.length}</span>
    </div>
    <p class="muted small mt-1">El camino. Una lección a la vez, sin prisa.</p>

    <div class="card warm mt-3">
      <p class="serif" style="font-size:18px; color: var(--c-selva); line-height:1.35;">
        “Invertir no es apostar: es sembrar hoy para cosechar mañana.”
      </p>
    </div>

    <div class="list mt-4">
      ${lessons.map((l, i) => {
        const isDone = completed.has(l.id);
        const isCurrent = !isDone && (i === 0 || completed.has(lessons[i - 1].id));
        return `
          <button class="item" data-l="${escapeHtml(l.id)}" ${isCurrent ? "" : ""}>
            <div class="leading" style="background:${isDone ? "var(--c-selva)" : (isCurrent ? "var(--c-oro)" : "var(--c-cafe-08)")}; color:${isDone || isCurrent ? "var(--c-hueso)" : "var(--c-piedra)"};">
              ${isDone ? checkSvg() : (i + 1)}
            </div>
            <div class="main">
              <div class="title">${escapeHtml(l.titulo)}</div>
              <div class="sub">${escapeHtml(l.resumen)} · ${escapeHtml(l.duracion)}</div>
            </div>
            <div class="trailing">
              <span class="caption">${isDone ? "Listo" : (isCurrent ? "Sigue" : "Próximo")}</span>
            </div>
          </button>
        `;
      }).join("")}
    </div>

    <p class="caption mt-6">Los videos se subirán desde producción. Mientras tanto, puedes leer cada lección y completar el repaso.</p>
  `;

  return {
    html: view,
    onMount(root) {
      root.querySelectorAll("[data-l]").forEach(b => {
        b.addEventListener("click", () => navigate(`/aprende/${b.dataset.l}`));
      });
    },
  };
}

export async function renderLeccion({ id }) {
  const lessons = await loadLessons();
  const l = lessons.find(x => x.id === id);
  if (!l) { navigate("/aprende"); return { html: "" }; }
  const done = (state.get().lecciones?.completadas || []).includes(l.id);

  const view = html`
    <button class="btn text" id="backBtn" style="padding-left:0;">← Volver a Aprende</button>

    <div class="mt-2">
      <div class="eyebrow">Lección · ${escapeHtml(l.duracion)}</div>
      <h1 class="serif" style="font-size:26px; color: var(--c-selva); margin-top:2px;">${escapeHtml(l.titulo)}</h1>
      <p class="muted small mt-1">${escapeHtml(l.resumen)}</p>
    </div>

    <div class="mt-4">
      ${videoPlayer({ src: l.videoSrc, poster: l.poster, captions: l.captions, title: l.titulo, duracion: l.duracion })}
    </div>

    <div class="card mt-4">
      <p class="small" style="line-height:1.6;">${escapeHtml(l.cuerpo)}</p>
    </div>

    <div class="card warm mt-4">
      <div class="card-title" style="color: var(--c-selva);">Repaso rápido</div>
      <p class="small mt-2"><strong>${escapeHtml(l.preguntaCheck.pregunta)}</strong></p>
      <div class="choices mt-3" id="checkOpts">
        ${l.preguntaCheck.opciones.map(op => `
          <button class="choice" data-op="${escapeHtml(op.id)}" data-correct="${op.correcta ? "1" : "0"}">
            <span class="glyph" aria-hidden="true">•</span>
            <span class="copy"><span class="title">${escapeHtml(op.texto)}</span></span>
          </button>
        `).join("")}
      </div>
      <p id="feedback" class="caption mt-3" aria-live="polite"></p>
    </div>

    <div class="sticky-foot mt-5">
      <button class="btn primary block" id="completeBtn" ${done ? "" : "disabled"}>
        ${done ? "Lección completada" : "Marcar como completada"}
      </button>
    </div>
  `;

  return {
    html: view,
    onMount(root) {
      attachVideoPlayers(root);
      root.querySelector("#backBtn").addEventListener("click", () => navigate("/aprende"));

      const completeBtn = root.querySelector("#completeBtn");
      const feedback = root.querySelector("#feedback");
      let answered = false;

      root.querySelectorAll("[data-op]").forEach(btn => {
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          const isRight = btn.dataset.correct === "1";
          root.querySelectorAll("[data-op]").forEach(b => { if (b !== btn) b.style.opacity = "0.6"; });
          btn.classList.add("selected");
          if (isRight) {
            feedback.innerHTML = `<span style="color: var(--c-triunfo); font-weight:600;">✓ Eso es.</span> Ahora puedes marcarla como completada.`;
            completeBtn.disabled = false;
          } else {
            feedback.innerHTML = `<span style="color: var(--c-barro); font-weight:600;">No es esa.</span> Sin presión — repasa la lección y vuelve a intentar.`;
            // Allow retry
            setTimeout(() => {
              answered = false;
              btn.classList.remove("selected");
              root.querySelectorAll("[data-op]").forEach(b => b.style.opacity = "1");
            }, 1600);
          }
        });
      });

      completeBtn.addEventListener("click", () => {
        if (done) { navigate("/aprende"); return; }
        state.completeLeccion(l.id);
        if (l.logro) state.addLogro(l.logro);
        celebrate({ count: 24 });
        // Brief celebration sheet
        showSheet({
          centered: true,
          ariaLabel: "Logro desbloqueado",
          html: `
            <div class="center-text stack gap-3" style="align-items:center;">
              <div style="width:64px; height:64px; border-radius:50%;
                background: linear-gradient(140deg, var(--c-oro), var(--c-barro)); color: var(--c-hueso);
                display:grid; place-items:center; font-size:30px;">🏅</div>
              <h2 class="serif" style="font-size:22px; color: var(--c-selva);">¡Lo lograste!</h2>
              <p class="small">Diste otro paso hacia el futuro de tu familia.</p>
              ${l.logro ? `<div class="chip oro" style="margin-top:6px;">Logro · ${escapeHtml(l.logro.titulo)}</div>` : ""}
              <button class="btn primary block mt-4" id="closeSheet">Seguir</button>
            </div>
          `,
        });
        document.getElementById("closeSheet")?.addEventListener("click", () => {
          closeSheet();
          navigate("/aprende");
        });
      });
    },
  };
}

function checkSvg() {
  return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
}
