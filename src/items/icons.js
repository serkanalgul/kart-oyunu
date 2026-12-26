// Güç ikonları: 64x64, dış dosyasız, gradyansız (kimlik çakışması olmaz), koyu konturlu. itemIcon(id) → SVG dizesi
const K = '#1b1236';
const body = {
  // Alev püskürten çift ok
  turbo: `<g stroke="${K}" stroke-width="3.200" stroke-linejoin="round"><path fill="#ff4a2a" d="M30 12C21 11 17 16 10 14c3 4 1 6-6 7 5 3 6 5 1 9 5 0 6 3 0 7 5 0 7 3 3 8 6-3 13 5 22 6z"/><path fill="#ffb021" d="M22 10h13l15 22-15 22H22l12-22z"/><path fill="#ffe95c" d="M37 14h10l14 18-14 18H37l11-18z"/></g><path d="M20 23l-7 1M23 32H12M20 41l-7-1" stroke="#ffd23c" stroke-width="3.600" stroke-linecap="round"/><path d="M29 14.500l4 0 5 7M44 18l3 0 4 5" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>`,
  // Havai fişek roketi: çizgili gövde, sopa, kıvılcımlar
  fuze: `<path d="M23 41 7 57" stroke="${K}" stroke-width="7" stroke-linecap="round"/><path d="M23 41 7 57" stroke="#e8b06a" stroke-width="3" stroke-linecap="round"/><g transform="rotate(45 36 28)" stroke="${K}" stroke-width="3.200" stroke-linejoin="round"><path fill="#ffd23c" d="M27 40l-8 9 9 0zM45 40l8 9-9 0z"/><path fill="#ff3d7f" d="M26 20h20v27H26z"/><path fill="#ffd23c" d="M36 1 49 21H23z"/></g>
<g transform="rotate(45 36 28)"><path fill="#fff" d="M27.600 28.500 44.400 23v6L27.600 34.500zM27.600 39.500 44.400 34v6L27.600 45.500z"/></g>
<g stroke-linecap="round" stroke-width="3.400" fill="none"><path stroke="#ffd23c" d="M25 53l2 6M31 50l5 5"/><path stroke="#6fe3ff" d="M10 40l-5-2M14 34l-4-5"/></g>`,
  // Sabun balonu içinde arma
  kalkan: `<circle cx="32" cy="32" r="27" fill="#37c8f5" stroke="${K}" stroke-width="3.200"/><circle cx="32" cy="32" r="22.500" fill="#9beeff"/><path d="M32 13c5 4 10 5 15 5 1 15-4 26-15 32-11-6-16-17-15-32 5 0 10-1 15-5z" fill="#2f63ff" stroke="${K}" stroke-width="3.200" stroke-linejoin="round"/><path d="M32 18.500c3.500 2.500 7 3.600 10.700 3.900.200 10.600-3.200 18.300-10.700 23z" fill="#6ea2ff"/><path d="M24.500 31l5.500 6 10-11.500" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/><path d="M11 24c2-6 6-10 11-12.500" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
  // Devrilen ince belli bardaktan dökülen göl
  yag: `<path d="M6 51c0-6 8-7 13-8 6-1 9-5 17-4 6 1 7 4 13 4 6 1 10 4 9 9-1 6-12 8-27 8S6 57 6 51z" fill="#c23a12" stroke="${K}" stroke-width="3.200"/><path d="M14 50c3-3 9-2 13-4" stroke="#ffc27a" stroke-width="3.400" stroke-linecap="round" fill="none"/><ellipse cx="42" cy="51" rx="6" ry="2.200" fill="#ff8a4a"/>
<g transform="rotate(-62 38 24)" stroke="${K}" stroke-width="3.200" stroke-linejoin="round"><path fill="#d9f4ff" d="M27 4h22c1 7-5 10-5 16 0 7 6 9 4 18-1 4-19 4-20 0-2-9 4-11 4-18 0-6-6-9-5-16z"/><path fill="#d8501a" stroke="none" d="M31.500 14c1.200 2 2 4 2 6.500 0 7-5.500 9.500-4 16.500 1 2 16 2 17 0 1.500-7-4-9.500-4-16.500 0-2.500.8-4.500 2-6.500z"/></g><path d="M22 33c-3 3-4 6-3 10 4 2 7 0 7-3 0-3-1-5-4-7z" fill="#d8501a" stroke="${K}" stroke-width="2.600" stroke-linejoin="round"/>`,
  // Fırtına bulutu ve çatallı şimşek
  simsek: `<path d="M17 37C8 37 4 31 5 25c1-6 6-8 10-8 2-8 9-12 17-11 7 0 12 4 14 10 8-1 13 4 13 11 0 6-5 10-11 10z" fill="#7a5cff" stroke="${K}" stroke-width="3.200" stroke-linejoin="round"/><path d="M12 23c2-3 5-3 7-3 1-6 6-10 13-9" fill="none" stroke="#c9bcff" stroke-width="4" stroke-linecap="round"/><path d="M34 22 19 43h11l-5 17 22-24H36l8-14z" fill="#ffe14d" stroke="${K}" stroke-width="3.200" stroke-linejoin="round"/><path d="M35 26.500 26 39.500" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M10 45l-3 7M54 44l-3 7" stroke="#6fe3ff" stroke-width="3.600" stroke-linecap="round"/>`,
  // Kutupları kıvılcımlı mıknatıs + enerji küresi
  miknatis: `<g transform="rotate(-38 32 32) translate(2 3)" stroke="${K}" stroke-width="3.200" stroke-linejoin="round"><path fill="#19c98f" d="M10 23h13v13c0 5 4 9 9 9s9-4 9-9V23h13v13c0 12-10 22-22 22S10 48 10 36z"/><path fill="#fff" d="M10 13h13v11H10zM41 13h13v11H41z"/><path d="M15 37c0 8 5 14 12 16" fill="none" stroke="#9affd9" stroke-width="3.400" stroke-linecap="round"/></g><circle cx="22" cy="16" r="7" fill="#ffe14d" stroke="${K}" stroke-width="2.800"/><circle cx="20" cy="14" r="2" fill="#fff"/><path d="M10 8 6 4M31 7l2-5M36 14l5-3" stroke="#6fe3ff" stroke-width="3.400" stroke-linecap="round"/>`,
};
/** Arayüzde kullanılabilecek ad ve vurgu rengi */
export const ITEM_INFO = {
  turbo: { name: 'Turbo', color: '#ff8a1f' }, fuze: { name: 'Fişek', color: '#ff3d7f' }, kalkan: { name: 'Balon', color: '#37c8f5' },
  yag: { name: 'Çay Gölü', color: '#d8501a' }, simsek: { name: 'Şimşek', color: '#8f76ff' }, miknatis: { name: 'Mıknatıs', color: '#19c98f' },
};
export function itemIcon(id) { return body[id] ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">${body[id]}</svg>` : ''; }
