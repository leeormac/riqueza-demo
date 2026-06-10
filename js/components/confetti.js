// Brief, tasteful papel-picado burst at real milestones. Reduced-motion safe.

const PALETTE = ["#2D7DD2", "#D43F73", "#43A85B", "#D89A2A"];

export function celebrate({ count = 28, duration = 1500 } = {}) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const host = document.getElementById("confettiMount");
  if (!host) return;
  const W = host.clientWidth || 390;
  for (let i = 0; i < count; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.style.left = (Math.random() * W).toFixed(1) + "px";
    piece.style.background = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    piece.style.animationDuration = (1.2 + Math.random() * 0.8).toFixed(2) + "s";
    piece.style.animationDelay = (Math.random() * 0.2).toFixed(2) + "s";
    piece.style.transform = `rotate(${Math.floor(Math.random() * 360)}deg)`;
    piece.style.width = (6 + Math.random() * 6).toFixed(1) + "px";
    piece.style.height = (10 + Math.random() * 10).toFixed(1) + "px";
    host.appendChild(piece);
  }
  setTimeout(() => { host.innerHTML = ""; }, duration + 400);
}
