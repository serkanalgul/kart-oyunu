// Olay hattı: modüller birbirini import etmez, buradan haberleşir.
const map = new Map();
export const bus = {
  on(type, fn) { if (!map.has(type)) map.set(type, new Set()); map.get(type).add(fn); return () => map.get(type)?.delete(fn); },
  emit(type, data = {}) { const s = map.get(type); if (s) for (const f of [...s]) { try { f(data); } catch (e) { console.error('[bus]', type, e); } } },
};
