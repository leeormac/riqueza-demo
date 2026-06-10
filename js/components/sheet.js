// Bottom sheet + center modal helpers. One mount point; closes on scrim click + ESC.

const mount = () => document.getElementById("sheetMount");

let activeKeyHandler = null;

export function showSheet({ title, html: bodyHtml, centered = false, onClose, ariaLabel }) {
  const m = mount();
  const scrim = document.createElement("div");
  scrim.className = "scrim" + (centered ? " center" : "");
  scrim.setAttribute("role", "dialog");
  scrim.setAttribute("aria-modal", "true");
  if (ariaLabel) scrim.setAttribute("aria-label", ariaLabel);

  const sheet = document.createElement("div");
  sheet.className = "sheet" + (centered ? " center" : "");
  sheet.innerHTML = `
    ${!centered ? '<div class="handle" aria-hidden="true"></div>' : ""}
    ${title ? `<h2 class="mb-3" style="font-size:22px;">${title}</h2>` : ""}
    <div class="sheet-body">${bodyHtml || ""}</div>
  `;
  scrim.appendChild(sheet);
  m.appendChild(scrim);

  // Click on scrim (not the sheet itself) closes.
  scrim.addEventListener("click", (e) => {
    if (e.target === scrim) closeSheet(onClose);
  });
  // ESC closes
  activeKeyHandler = (e) => { if (e.key === "Escape") closeSheet(onClose); };
  document.addEventListener("keydown", activeKeyHandler);

  return {
    el: sheet,
    close: () => closeSheet(onClose),
  };
}

export function closeSheet(onClose) {
  const m = mount();
  if (!m) return;
  m.innerHTML = "";
  if (activeKeyHandler) {
    document.removeEventListener("keydown", activeKeyHandler);
    activeKeyHandler = null;
  }
  if (typeof onClose === "function") onClose();
}
