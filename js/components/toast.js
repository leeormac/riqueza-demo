// Tiny toast — short, calm confirmation. Respects reduced motion.

let activeTimer = null;

export function showToast(text, ms = 2400) {
  const mount = document.getElementById("toastMount");
  if (!mount) return;
  mount.innerHTML = `<div class="toast" role="status">${text}</div>`;
  if (activeTimer) clearTimeout(activeTimer);
  activeTimer = setTimeout(() => { mount.innerHTML = ""; }, ms);
}
