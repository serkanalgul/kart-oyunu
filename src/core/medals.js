// Madalya süreleri (ms, 3 tur). Pistler dondurulunca tests/usta.mjs çıktısına göre ayarlandı.
const M = (a, g, b) => ({ altin: a, gumus: g, bronz: b });
export const MEDALS = { col: { race: M(108000, 114500, 123500), time: M(107500, 113500, 122500) }, dag: { race: M(96500, 102500, 110500), time: M(96000, 101500, 109500) }, neon: { race: M(104000, 111000, 119500), time: M(103500, 110000, 118500) }, kar: { race: M(103500, 110000, 118500), time: M(103000, 109000, 117500) } };
export const medalFor = (t, mode, ms) => { const m = MEDALS[t]?.[mode]; return !m || !(ms > 0) ? null : ms <= m.altin ? 'altin' : ms <= m.gumus ? 'gumus' : ms <= m.bronz ? 'bronz' : null; };
