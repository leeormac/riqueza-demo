// Riqueza — central store with localStorage persistence + tiny pub/sub.
// Single source of truth for the demo. All screens read & write through here.

import { STORAGE_PREFIX } from "../config.js";

const STATE_KEY = STORAGE_PREFIX + "state";
const ONBOARDED_KEY = STORAGE_PREFIX + "onboarded";

let _state = null;
const _subs = new Set();

function defaultState() {
  return {
    onboarded: false,
    user: null,
    perfil: null,
    banco: { vinculado: false, nombre: "", ultimos4: "" },
    saldo: 0,
    cartera: { holdings: [], history: [] },
    constancia: { meses: 0, ultimoAporte: null },
    logros: [],
    recipientesPredeterminados: [],
    tarjeta: {
      solicitada: false,
      aprobada: false,
      ultimos4: "0428",
      cashbackPct: 2,
      cashbackAcumulado: 0,
      autoInvertir: false,
      compras: [],
    },
    remesas: [],
    lecciones: { completadas: [], actual: 1 },
    milestones: {
      onboardingHecho: false,
      primeraInversion: false,
      primeraLeccion: false,
      primeraRemesa: false,
      tarjetaActivada: false,
      tresMeses: false,
    },
    onboardingDraft: {
      objetivo: null,
      horizonte: null,
      tolerancia: null,
      aporteMensual: null,
      experiencia: null,
    },
  };
}

export async function init() {
  const raw = localStorage.getItem(STATE_KEY);
  if (raw) {
    try {
      _state = JSON.parse(raw);
    } catch {
      _state = defaultState();
    }
  } else {
    _state = defaultState();
  }
  // Make sure new keys appear on existing local stores (forward-compat for the demo).
  _state = { ...defaultState(), ..._state };
  _state.tarjeta = { ...defaultState().tarjeta, ...(_state.tarjeta || {}) };
  _state.milestones = { ...defaultState().milestones, ...(_state.milestones || {}) };
  _state.onboardingDraft = { ...defaultState().onboardingDraft, ...(_state.onboardingDraft || {}) };

  // Re-read onboarded flag from its dedicated key (matches the requested flag name).
  const onbFlag = localStorage.getItem(ONBOARDED_KEY);
  if (onbFlag !== null) _state.onboarded = onbFlag === "true";
}

export function get() {
  return _state;
}

// Mutate and notify. `mutator(draft)` modifies in place; or pass a partial object.
export function update(mutator) {
  if (typeof mutator === "function") mutator(_state);
  else Object.assign(_state, mutator);
  persist();
  _subs.forEach((fn) => {
    try { fn(_state); } catch (e) { console.error(e); }
  });
}

export function subscribe(fn) {
  _subs.add(fn);
  return () => _subs.delete(fn);
}

function persist() {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(_state));
    localStorage.setItem(ONBOARDED_KEY, String(_state.onboarded));
  } catch (e) {
    console.warn("No se pudo persistir el estado:", e);
  }
}

// Reset wipes everything and restarts onboarding.
export function reset() {
  try {
    localStorage.removeItem(STATE_KEY);
    localStorage.removeItem(ONBOARDED_KEY);
  } catch {}
  _state = defaultState();
  _subs.forEach((fn) => fn(_state));
}

// Seed the post-onboarding "Tony" baseline so the dashboard never looks empty.
export async function seedTony() {
  const res = await fetch("./data/tony.json");
  const tony = await res.json();
  update((s) => {
    s.user = tony.user;
    s.perfil = tony.perfil;
    s.banco = tony.banco;
    s.saldo = tony.saldo;
    s.cartera = tony.cartera;
    s.constancia = tony.constancia;
    s.logros = [...tony.logros];
    s.recipientesPredeterminados = tony.recipientesPredeterminados;
    s.tarjeta = { ...s.tarjeta, ...tony.tarjeta };
    s.remesas = tony.remesas || [];
    s.lecciones = tony.lecciones;
    s.onboarded = true;
    s.milestones.onboardingHecho = true;
    s.milestones.primeraInversion = true;
    s.milestones.tresMeses = (tony.constancia?.meses ?? 0) >= 3;
  });
}

// ============== Domain helpers ==============

export function addLogro(logro) {
  update((s) => {
    if (!s.logros.find((l) => l.id === logro.id)) {
      s.logros.unshift({ ...logro, fecha: new Date().toISOString().slice(0, 10) });
    }
  });
}

export function recordHoldingPurchase({ ticker, dollars, price }) {
  if (!ticker || !dollars || !price) return;
  update((s) => {
    s.saldo = Math.max(0, +(s.saldo - dollars).toFixed(2));
    const existing = s.cartera.holdings.find((h) => h.ticker === ticker);
    const newShares = dollars / price;
    if (existing) {
      const totalShares = existing.shares + newShares;
      const blendedCost = ((existing.costBasis * existing.shares) + (price * newShares)) / totalShares;
      existing.shares = +totalShares.toFixed(6);
      existing.costBasis = +blendedCost.toFixed(4);
    } else {
      s.cartera.holdings.push({
        ticker,
        shares: +newShares.toFixed(6),
        costBasis: +price.toFixed(4),
      });
    }
    s.milestones.primeraInversion = true;
  });
}

export function addCash(amount) {
  update((s) => { s.saldo = +(s.saldo + amount).toFixed(2); });
}

export function addRemesa(remesa) {
  update((s) => {
    s.remesas.unshift(remesa);
    s.saldo = Math.max(0, +(s.saldo - (remesa.totalUsd ?? remesa.amountUsd)).toFixed(2));
    s.milestones.primeraRemesa = true;
  });
}

export function setRemesaEntregada(id) {
  update((s) => {
    const r = s.remesas.find((x) => x.id === id);
    if (r) r.estado = "Entregado";
  });
}

export function completeLeccion(id) {
  update((s) => {
    if (!s.lecciones.completadas.includes(id)) {
      s.lecciones.completadas.push(id);
      s.milestones.primeraLeccion = true;
    }
  });
}

export function applyForCard() {
  update((s) => {
    s.tarjeta.solicitada = true;
    s.tarjeta.aprobada = true;
    s.milestones.tarjetaActivada = true;
  });
}

export function toggleAutoInvest() {
  update((s) => { s.tarjeta.autoInvertir = !s.tarjeta.autoInvertir; });
}

// "Sweep" any accrued cashback into a default cartera position (VOO) when auto-invest is on.
// Called on demand by the tarjeta screen when the user adds purchases.
export function sweepCashbackIntoCartera(price) {
  const s = get();
  if (!s.tarjeta.autoInvertir || s.tarjeta.cashbackAcumulado <= 0 || !price) return null;
  const dollars = s.tarjeta.cashbackAcumulado;
  recordHoldingPurchase({ ticker: "VOO", dollars, price });
  update((st) => { st.tarjeta.cashbackAcumulado = 0; });
  return dollars;
}

export function addPurchase(p) {
  update((s) => {
    s.tarjeta.compras.unshift(p);
    const cb = +(p.monto * (s.tarjeta.cashbackPct / 100)).toFixed(2);
    s.tarjeta.cashbackAcumulado = +(s.tarjeta.cashbackAcumulado + cb).toFixed(2);
  });
}
