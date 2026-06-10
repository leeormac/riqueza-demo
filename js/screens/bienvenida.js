// Bienvenida — first hero screen. Calm, warm, plain-spoken.

import { html } from "../format.js";

export function renderBienvenida() {
  const view = html`
    <section class="hero" style="padding-top:32px;">
      <div class="eyebrow">Riqueza</div>
      <h1 class="display" style="color: var(--c-selva);">Construye<br/>tu riqueza,<br/>paso a paso.</h1>
      <p class="serif-quote mt-3" style="font-style: italic; color: var(--c-barro);">
        “Invertir no es apostar: es sembrar hoy para cosechar mañana.”
      </p>
      <p class="muted mt-4" style="font-size:15px;">
        Bienvenido a Riqueza. Aquí tu dinero trabaja con paciencia, igual que tú. Vamos a conocerte un poquito para preparar tu primer paso.
      </p>
    </section>

    <div class="stack gap-3 mt-6">
      <button class="btn primary block" data-go="/idoneidad">Empezar</button>
      <button class="btn text block" data-go="/idoneidad">Tu futuro, sembrado hoy</button>
    </div>

    <p class="caption center-text mt-6">Demo · Sin dinero real · Solo para uso interno.</p>
  `;
  return { html: view };
}
