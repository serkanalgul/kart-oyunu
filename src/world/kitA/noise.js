// Belirlenimci gürültü işlevleri (tohumlu, Math.random yok).
export const hash2 = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
/** 0..1 değer gürültüsü. per>0 ise döşenebilir */
export function vnoise(x, y, s = 0, per = 0) {
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10);
  let a = i, b = i + 1, c = j, d = j + 1; if (per) { a = ((a % per) + per) % per; b = ((b % per) + per) % per; c = ((c % per) + per) % per; d = ((d % per) + per) % per; }
  const p = hash2(a, c, s), q = hash2(b, c, s), r = hash2(a, d, s), t = hash2(b, d, s); return (p + (q - p) * u) * (1 - v) + (r + (t - r) * u) * v;
}
export function fbm(x, y, oct = 4, s = 0, per = 0) { let a = .5, f = 0, n = 0; for (let o = 0; o < oct; o++) { f += a * vnoise(x, y, s + o * 17, per); n += a; a *= .5; x *= 2; y *= 2; per *= 2; } return f / n; }
export function ridge(x, y, oct = 4, s = 0) { let a = .5, f = 0, n = 0; for (let o = 0; o < oct; o++) { const v = 1 - Math.abs(vnoise(x, y, s + o * 31) * 2 - 1); f += a * v * v; n += a; a *= .5; x = x * 2.03 + 7.1; y = y * 2.03 - 3.7; } return f / n; }
/** Ucuz 3B gürültü (kaya yüzeyi) */
export const n3 = (x, y, z, s = 0) => (vnoise(x + y * .37, z - y * .21, s) + vnoise(y + z * .31, x * .83 + 9, s + 5)) * .5;
