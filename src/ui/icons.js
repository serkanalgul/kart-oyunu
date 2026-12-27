// Arayüz ikonları (48x48, dolgu = currentColor). Hepsi bu oyun için çizildi; harfler gibi 9° yatık.
const K = '#1b1236', w = (b, vb = '0 0 48 48') => `<svg viewBox="${vb}" aria-hidden="true">${b}</svg>`, L = 'fill="none" stroke="currentColor" stroke-linecap="square" stroke-linejoin="miter"';
const I = {
  back: `<path fill="currentColor" d="M27 7h13L26 24l9 17H22L11 24z"/>`, next: `<path fill="currentColor" d="M22 7H9l9 17L5 41h13l16-17z" transform="translate(6)"/>`,
  left: `<path fill="currentColor" d="M31 6 9 24l17 18V32l-6-8 9-8z"/><path fill="currentColor" opacity=".55" d="M45 6 27 21l-2 3 15 18V32l-6-8 9-8z"/>`, right: `<path fill="currentColor" d="M22 6l17 18-22 18V32l9-8-6-8z"/><path fill="currentColor" opacity=".55" d="M8 6l15 18-2 3L3 42V32l9-8-6-8z"/>`,
  pause: `<path fill="currentColor" d="M14 8h9l-5 32H9zM30 8h9l-5 32h-9z"/>`, play: `<path fill="currentColor" d="M14 6l28 18L10 42z"/>`,
  gear: `<path fill="currentColor" fill-rule="evenodd" d="M20 4h8l1.500 5.500 4.500 2L39 9l5 7-4 4v6l4 5-5 7-5.500-2.500-4.500 2L28 44h-8l-1.500-6.500-4.500-2L9 38l-5-7 4-5v-6l-4-4 5-7 5.500 2.500 4-2zM24 16a8 8 0 1 0 .01 0z"/>`,
  help: `<path fill="currentColor" d="M14 6h16l8 7v10l-8 6h-3v5h-9V23h8l3-3v-3l-2-2h-6l-3 3v3H9v-9zM18 38h9v7h-9z"/>`,
  flag: `<path fill="currentColor" d="M8 3h5L8 45H3z"/><path fill="currentColor" fill-rule="evenodd" d="M15 4h32l-3 27H12zM19 8l-.7 6.500h8L27 8zM34.800 8l-.8 6.500h8l.7-6.500zM26.300 14.500l-.8 6.500h8l.7-6.500zM17.600 21l-.7 6h8l.7-6zM33.400 21l-.7 6h8l.7-6z"/>`,
  clock: `<path fill="currentColor" d="M18 2h13v6H18zM37 9l5 5-3 3-5-5z"/><path fill="currentColor" fill-rule="evenodd" d="M24 9a18 18 0 1 0 .01 0zM24 15a12 12 0 1 1-.01 0zM22 19h5v8l6 4-3 4-8-5z"/>`,
  cup: `<path fill="currentColor" d="M13 5h23v4h8c0 9-4 14-10 15-2 4-4 5-6 6l1 6h6v7H13v-7h6l1-6c-3-1-5-3-6-6C8 23 5 18 5 9h8zm0 9h-3c0 2 1 4 3 5zm23 0v5c2-1 3-3 3-5z"/>`,
  drift: `<path ${L} stroke-width="5.500" d="M8 43C9 27 17 19 34 17"/><path ${L} stroke-width="5.500" d="M22 43c1-8 5-12 14-13" opacity=".6"/><path fill="currentColor" d="M31 5l14 12-14 11z"/>`,
  nitro: `<path fill="currentColor" d="M27 3c2 8 12 13 12 26 0 9-6 15-15 15S9 38 9 30c0-8 5-11 6-18 4 2 5 5 5 9 4-4 7-10 7-18zM25 25c-1 6-7 7-7 13 0 3 2 5 6 5s7-2 7-6c0-5-5-6-6-12z" fill-rule="evenodd"/>`,
  brake: `<path fill="currentColor" d="M13 6h26l-2 12H11zM10 22h26l-1 6H9zM8 32h26l-1 6H7z"/>`, item: `<path ${L} stroke-width="4" d="M24 5l17 10v18L24 43 7 33V15z"/>`,
  tilt: `<path fill="currentColor" d="M9 15l29-6 4 20-29 6zM15 19l3 11 18-4-2-11z" fill-rule="evenodd"/><path ${L} stroke-width="4" d="M8 40c9 5 21 5 31 0"/><path fill="currentColor" d="M3 34l11 1-6 9zM45 34l-11 1 6 9z"/>`,
  buttons: `<path fill="currentColor" d="M5 13h17v22H5zM26 13h17v22H26z"/><path fill="${K}" d="M16 18v12l-7-6zM32 18v12l7-6z"/>`,
  sound: `<path fill="currentColor" d="M5 17h9l12-11v36L14 31H5z"/><path ${L} stroke-width="4" d="M32 16c4 5 4 11 0 16M38 10c7 8 7 20 0 28"/>`, eye: `<path fill="currentColor" fill-rule="evenodd" d="M2 24C11 7 37 7 46 24 37 41 11 41 2 24zM24 14a10 10 0 1 0 .01 0zM24 19a5 5 0 1 1-.01 0z"/>`,
  user: `<path fill="currentColor" d="M24 4a10 10 0 1 1-.01 0zM6 44c0-12 7-17 18-17s18 5 18 17z"/>`, retry: `<path ${L} stroke-width="6" d="M38 17A16 16 0 1 0 40 27"/><path fill="currentColor" d="M44 5v18H27z"/>`, home: `<path fill="currentColor" d="M24 4l21 18h-6v21H28V30h-8v13H9V22H3z"/>`,
  uturn: `<path ${L} stroke-width="7" d="M13 42V21c0-14 22-14 22 0v5"/><path fill="currentColor" d="M22 24h25L35 41z"/>`, share: `<path ${L} stroke-width="4" d="M15 19H9v23h30V19h-6M24 30V7"/><path fill="currentColor" d="M14 14L24 3l10 11z"/>`, plus: `<path ${L} stroke-width="4" d="M8 8h32v32H8z"/><path fill="currentColor" d="M21 15h6v6h6v6h-6v6h-6v-6h-6v-6h6z"/>`,
  del: `<path fill="currentColor" fill-rule="evenodd" d="M16 9h29v30H16L3 24zM22 18l6 6-6 6 4 4 6-6 6 6 4-4-6-6 6-6-4-4-6 6-6-6z"/>`, check: `<path ${L} stroke-width="7" d="M9 25l10 10L39 12"/>`, wifi: `<path fill="currentColor" d="M4 18c11-11 29-11 40 0l-5 5c-9-8-21-8-30 0zM13 27c6-6 16-6 22 0l-5 5c-4-3-8-3-12 0zM24 34l5 5-5 5-5-5z"/>`, phone: `<path fill="currentColor" fill-rule="evenodd" d="M14 3h20v42H14zM18 8v29h12V8z"/>`,
  list: `<path fill="currentColor" d="M6 8h7l-1 8H5zM17 8h27l-1 8H16zM5 20h7l-1 8H4zM16 20h27l-1 8H15zM4 32h7l-1 8H3zM15 32h27l-1 8H14z"/>`,
  ghost: `<path fill="currentColor" fill-rule="evenodd" d="M8 44V20C8 0 40 0 40 20v24l-6-6-5 6-5-6-5 6-5-6zM16 17v8h5v-8zM27 17v8h5v-8z"/>`,
};
/** Madalya: kurdele + sekizgen pul, içinde bayrak dikişi */
const MED = { altin: ['#ffcf1f', '#c98500'], gumus: ['#dfe8f5', '#7f8fae'], bronz: ['#ff9d5c', '#a8501c'] };
export const medal = k => w(`<path d="M11 3h10l5 15-8 4zM37 3H27l-5 15 8 4z" fill="#ff4a2a" stroke="${K}" stroke-width="2.500" stroke-linejoin="round"/><path d="M18 16h12l8 8v10l-8 8H18l-8-8V24z" fill="${MED[k][0]}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/><path d="M19 21h10l5 5v6l-5 5H19l-5-5v-6z" fill="none" stroke="${MED[k][1]}" stroke-width="2.500"/><path d="M20 25h5v4h5v4h-5v-4h-5z" fill="${MED[k][1]}"/>`);
export const ic = n => w(I[n] ?? '');
/** Logo: iki satır, alev kuyruklu, damalı şerit */
export const logo = () => `<svg class="logo" viewBox="0 0 420 186" role="img" aria-label="Nitro Tayfa"><g transform="rotate(-3 210 93)">
<path d="M44 62 86 40l-8 16 58-29-10 20h214l36 44-44 46H92l12-15-50 5 24-21-40 0 28-22-28-4 24-17-20-4z" fill="${K}" stroke="${K}" stroke-width="26" stroke-linejoin="round"/>
<path d="M44 62 86 40l-8 16 58-29-10 20h214l36 44-44 46H92l12-15-50 5 24-21-40 0 28-22-28-4 24-17-20-4z" fill="#ff4a2a"/><path d="M318 47h22l36 44-44 46h-22l44-46z" fill="#ffd23c"/>
<path d="M104 144h214l-3 16H101z" fill="#fff"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `<path d="M${106 + i * 21} 144h10l-1 8h-10zM${115 + i * 21} 152h10l-1 8h-10z" fill="${K}"/>`).join('')}
<g font-family="Tayfa" text-anchor="middle" stroke-linejoin="round"><text x="200" y="92" font-size="88" fill="#fff" stroke="${K}" stroke-width="13" paint-order="stroke">NİTRO</text><text x="218" y="140" font-size="60" fill="#ffd23c" stroke="${K}" stroke-width="12" paint-order="stroke">TAYFA</text></g></g></svg>`;
