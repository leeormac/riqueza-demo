// Video player with branded placeholder fallback.
// If videoSrc is missing or fails to load, we show a calm placeholder
// that fits the brand and never looks broken.

import { html, escapeHtml } from "../format.js";

export function videoPlayer({ src, poster, captions, title, duracion }) {
  const safeTitle = escapeHtml(title || "Video");
  const safeDur = escapeHtml(duracion || "");
  // Render the placeholder always; if a real video loads, we'll hide the placeholder.
  return html`
    <div class="video-frame" data-video-frame>
      ${src ? `
        <video
          preload="metadata"
          controls
          playsinline
          ${poster ? `poster="${escapeHtml(poster)}"` : ""}
          data-video-el
        >
          <source src="${escapeHtml(src)}" type="video/mp4" />
          ${captions ? `<track kind="captions" srclang="es" label="Español" src="${escapeHtml(captions)}" default />` : ""}
        </video>` : ""}
      <div class="video-placeholder" data-video-placeholder ${src ? "" : ""}>
        <div>
          <div class="play" aria-hidden="true"></div>
          <div class="title">${safeTitle}</div>
          <div class="meta">Video próximamente · se sube desde producción${safeDur ? " · " + safeDur : ""}</div>
        </div>
      </div>
    </div>
  `;
}

// Wire up after mount. Hides placeholder if the video element actually plays.
export function attachVideoPlayers(scope = document) {
  scope.querySelectorAll("[data-video-frame]").forEach((frame) => {
    const video = frame.querySelector("[data-video-el]");
    const placeholder = frame.querySelector("[data-video-placeholder]");
    if (!video) return; // pure placeholder; nothing to wire.

    // If the file 404s or otherwise errors, leave the placeholder visible.
    video.addEventListener("error", () => {
      video.style.display = "none";
      if (placeholder) placeholder.style.display = "grid";
    });

    // Once we have data, hide the placeholder.
    const reveal = () => {
      if (placeholder) placeholder.style.display = "none";
    };
    video.addEventListener("loadeddata", reveal);
    video.addEventListener("canplay", reveal);

    // If after a short window we still have no metadata, treat as missing.
    setTimeout(() => {
      if (video.readyState === 0) {
        video.style.display = "none";
        if (placeholder) placeholder.style.display = "grid";
      }
    }, 1200);
  });
}
