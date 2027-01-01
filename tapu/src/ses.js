// Küçük efektler, hepsi kodla üretilir.
let ac, kapali = localStorage.getItem('tapu_ses') === '0';
export const sesAcik = () => !kapali;
export const sesDegis = () => { kapali = !kapali; localStorage.setItem('tapu_ses', kapali ? '0' : '1'); };
addEventListener('pointerup', () => { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume().catch(() => {}); });
const ton = (f, t, d, g = .12, tip = 'triangle', f2) => { const o = ac.createOscillator(), v = ac.createGain(), z = ac.currentTime + t; o.type = tip; o.frequency.setValueAtTime(f, z); if (f2) o.frequency.exponentialRampToValueAtTime(f2, z + d); v.gain.setValueAtTime(g, z); v.gain.exponentialRampToValueAtTime(.001, z + d); o.connect(v).connect(ac.destination); o.start(z); o.stop(z + d); };
const S = {
  zar: () => { for (let i = 0; i < 6; i++) ton(700 + Math.random() * 900, i * .07 + Math.random() * .03, .05, .09, 'square'); },
  adim: () => ton(520, 0, .05, .07), al: () => { ton(620, 0, .1); ton(930, .08, .2); }, kira: () => { ton(880, 0, .07); ton(1180, .07, .14); },
  eksi: () => ton(300, 0, .25, .12, 'triangle', 170), kat: () => { ton(190, 0, .08, .2, 'square'); ton(190, .13, .08, .2, 'square'); ton(560, .26, .18); },
  kart: () => ton(420, 0, .18, .09, 'sine', 900), sira: () => { ton(660, 0, .14); ton(880, .13, .14); ton(1100, .26, .28); }, karakol: () => { ton(600, 0, .22, .09, 'square', 820); ton(600, .25, .22, .09, 'square', 820); },
  bitti: () => [523, 659, 784, 1047].forEach((f, i) => ton(f, i * .15, .4)),
};
export const cal = n => { if (!kapali && ac?.state === 'running') try { S[n]?.(); } catch { /* ses olmasa da oyun sürer */ } };
