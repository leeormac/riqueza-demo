// Warm-graded growth chart + sparkline. Calm, slow-feeling SVG visualizations.

import { html } from "../format.js";

// Renders a warm gradient growth area chart. data = array of numbers.
export function growthChart(data, opts = {}) {
  const w = opts.w ?? 320;
  const h = opts.h ?? 140;
  const pad = { t: 12, r: 12, b: 18, l: 12 };
  if (!data || data.length < 2) return `<svg class="chart" viewBox="0 0 ${w} ${h}" aria-hidden="true"></svg>`;
  const min = Math.min(...data) * 0.98;
  const max = Math.max(...data) * 1.02;
  const span = max - min || 1;
  const innerW = w - pad.l - pad.r;
  const innerH = h - pad.t - pad.b;
  const stepX = innerW / (data.length - 1);
  const points = data.map((v, i) => [pad.l + i * stepX, pad.t + innerH - ((v - min) / span) * innerH]);
  const linePath = points.map((p, i) => (i === 0 ? "M" : "L") + p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
  const areaPath = linePath + ` L${(pad.l + innerW).toFixed(1)},${(pad.t + innerH).toFixed(1)} L${pad.l},${(pad.t + innerH).toFixed(1)} Z`;
  const labels = opts.labels ?? [];
  return html`
    <svg class="chart" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="warmFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"  stop-color="#D89A2A" stop-opacity="0.35"/>
          <stop offset="60%" stop-color="#BF5638" stop-opacity="0.10"/>
          <stop offset="100%" stop-color="#BF5638" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <g class="grid">
        ${[0.25, 0.5, 0.75].map(f => `<line x1="${pad.l}" x2="${w - pad.r}" y1="${(pad.t + innerH * f).toFixed(1)}" y2="${(pad.t + innerH * f).toFixed(1)}"/>`).join("")}
      </g>
      <path class="area" d="${areaPath}"/>
      <path class="line" d="${linePath}"/>
      ${points.length ? `<circle cx="${points[points.length-1][0].toFixed(1)}" cy="${points[points.length-1][1].toFixed(1)}" r="4" fill="#BF5638" stroke="#FBF6EC" stroke-width="2"/>` : ""}
      ${labels.length ? `
        <g font-family="Archivo,system-ui" font-size="10" fill="#8A8073">
          ${labels.map((lab, i) => {
            const x = pad.l + (i * (innerW / (labels.length - 1)));
            return `<text x="${x.toFixed(1)}" y="${h - 4}" text-anchor="${i === 0 ? "start" : (i === labels.length - 1 ? "end" : "middle")}">${lab}</text>`;
          }).join("")}
        </g>` : ""}
    </svg>
  `;
}

// Compact sparkline (no labels, used inline on item rows).
export function sparkline(data, opts = {}) {
  const w = opts.w ?? 84;
  const h = opts.h ?? 28;
  if (!data || data.length < 2) return `<svg width="${w}" height="${h}" aria-hidden="true"></svg>`;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = (max - min) || 1;
  const stepX = w / (data.length - 1);
  const points = data.map((v, i) => [i * stepX, h - ((v - min) / span) * h]);
  const path = points.map((p, i) => (i === 0 ? "M" : "L") + p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
  const up = data[data.length - 1] >= data[0];
  const color = up ? "#43A85B" : "#BF5638";
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <path d="${path}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>
  </svg>`;
}

// Compound projection: monthly contribution C, years Y, annual rate r → series of yearly values.
export function compoundProjection(C, Y, annualRate) {
  const r = annualRate / 12;
  const out = [0];
  let v = 0;
  for (let m = 1; m <= Y * 12; m++) {
    v = v * (1 + r) + C;
    if (m % 12 === 0) out.push(+v.toFixed(2));
  }
  return out;
}
