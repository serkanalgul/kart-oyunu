// Ortak sabitler. Sürüş ayarları drive/tuning.js içindedir.
export const STEP = 1 / 60;
export const LAPS = 3;
export const GAME_VERSION = '0.1.0';
export const TRACK_IDS = ['col', 'dag', 'neon', 'kar'];
// Karakter kimlikleri sabittir (veritabanına yazılır). İstatistikler -2..+2, toplamı 0.
export const CHARACTERS = [
  { id: 'zipir',  name: 'Zıpır',        kind: 'tilki',            color: '#ff7a1a', stats: { speed: 0, accel: 1, handling: 1, weight: -2 } },
  { id: 'pofuduk',name: 'Pofuduk',      kind: 'panda',            color: '#3ecf6b', stats: { speed: 1, accel: -1, handling: -2, weight: 2 } },
  { id: 'nine',   name: 'Vızvız Nine',  kind: 'yarışçı nine',     color: '#e0428f', stats: { speed: 2, accel: -1, handling: 0, weight: -1 } },
  { id: 'marti',  name: 'Kaptan Martı', kind: 'martı',            color: '#2f8df0', stats: { speed: 0, accel: 2, handling: 0, weight: -2 } },
  { id: 'riza',   name: 'Çaycı Rıza',   kind: 'bıyıklı çaycı',    color: '#d8342c', stats: { speed: 0, accel: 0, handling: 0, weight: 0 } },
  { id: 'mirnav', name: 'Mırnav',       kind: 'kedi',             color: '#8a4bea', stats: { speed: -1, accel: 0, handling: 2, weight: -1 } },
  { id: 'ferit',  name: 'Robo Ferit',   kind: 'robot',            color: '#19c2c9', stats: { speed: 1, accel: 0, handling: -1, weight: 0 } },
  { id: 'golyat', name: 'Golyat',       kind: 'minicik hamster',  color: '#f5b921', stats: { speed: -1, accel: 1, handling: -1, weight: 1 } },
];
// Kutudan çıkan güçler (kimlikler sabit)
export const ITEMS = ['turbo', 'fuze', 'kalkan', 'yag', 'simsek', 'miknatis', 'yay', 'davul', 'nazar', 'parasut'];
