// Madalya süreleri (ms, 3 tur). Pistler dondurulunca tests/usta.mjs ile ayarlanır.
const M = (a, g, b) => ({ altin: a, gumus: g, bronz: b });
export const MEDALS = { col: { race: M(108e3, 115e3, 125e3), time: M(108e3, 115e3, 125e3) }, dag: { race: M(100e3, 107e3, 117e3), time: M(100e3, 107e3, 117e3) }, neon: { race: M(103e3, 110e3, 120e3), time: M(103e3, 110e3, 120e3) }, kar: { race: M(104e3, 111e3, 121e3), time: M(104e3, 111e3, 121e3) } };
export const medalFor = (t, mode, ms) => { const m = MEDALS[t]?.[mode]; return !m || !(ms > 0) ? null : ms <= m.altin ? 'altin' : ms <= m.gumus ? 'gumus' : ms <= m.bronz ? 'bronz' : null; };
