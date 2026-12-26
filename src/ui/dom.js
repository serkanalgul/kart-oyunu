// Küçük DOM yardımcıları. Metinler her zaman textContent ile basılır; `svg` yalnız kendi sabit çizimlerimizi alır.
/** el('div.a.b', {onclick, text, svg, style, ...öznitelik}, ...çocuklar) */
export function el(sel, props, ...kids) {
  const [tag, ...cls] = sel.split('.'), e = document.createElement(tag || 'div'); if (cls.length) e.className = cls.join(' '); if (tag === 'button') e.type = 'button';
  if (props) for (const k in props) { const v = props[k]; if (v == null || v === false) continue; if (k === 'text') e.textContent = v; else if (k === 'svg') e.innerHTML = v; else if (k === 'style') e.style.cssText = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c); return e;
}
/** Parmakla kaydırma: #app 90° dönükken de doğru eksende çalışsın diye tarayıcı kaydırması yerine transform */
export function dragScroll(box, inner, app, axis = 'y') {
  let id = null, p0 = 0, o0 = 0, off = 0, v = 0, last = 0, lt = 0, raf = 0, moved = false; const size = () => Math.max(0, axis === 'y' ? inner.scrollHeight - box.clientHeight : inner.scrollWidth - box.clientWidth);
  const at = e => app.toLocal(e.clientX, e.clientY)[axis], put = () => { off = Math.min(0, Math.max(-size(), off)); inner.style.transform = axis === 'y' ? `translate3d(0,${off}px,0)` : `translate3d(${off}px,0,0)`; box.classList.toggle('more', off > -size() + 2); };
  const glide = () => { if (id != null || Math.abs(v) < .02) return; off += v * 16; v *= .94; put(); raf = requestAnimationFrame(glide); };
  box.addEventListener('pointerdown', e => { if (id != null) return; id = e.pointerId; p0 = last = at(e); o0 = off; v = 0; lt = e.timeStamp; moved = false; cancelAnimationFrame(raf); });
  box.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const p = at(e); if (!moved && Math.abs(p - p0) > 6) { moved = true; try { box.setPointerCapture(id); } catch {} } if (!moved) return; off = o0 + p - p0; v = (p - last) / Math.max(1, e.timeStamp - lt); last = p; lt = e.timeStamp; put(); });
  const up = e => { if (e.pointerId !== id) return; id = null; glide(); }; box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  box.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true); box.addEventListener('wheel', e => { off -= e.deltaY; put(); }, { passive: true });
  return { reset() { off = 0; put(); }, show(child) { if (!child) return; const a = axis === 'y' ? child.offsetTop : child.offsetLeft, s = axis === 'y' ? child.offsetHeight : child.offsetWidth, b = axis === 'y' ? box.clientHeight : box.clientWidth; off = -(a + s / 2 - b / 2); put(); }, put };
}
/** Yatay çekme (karakter değiştirme): cb(-1|1), sürüklerken ondrag(px) */
export function swipe(node, app, cb) { let id = null, x0 = 0; node.addEventListener('pointerdown', e => { id = e.pointerId; x0 = app.toLocal(e.clientX, e.clientY).x; }); const up = e => { if (e.pointerId !== id) return; id = null; const d = app.toLocal(e.clientX, e.clientY).x - x0; if (Math.abs(d) > 36) cb(d < 0 ? 1 : -1); }; node.addEventListener('pointerup', up); node.addEventListener('pointercancel', () => { id = null; }); }
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const nextFrame = () => new Promise(r => { let d = 0; const f = () => { if (!d) { d = 1; r(); } }; requestAnimationFrame(() => setTimeout(f, 0)); setTimeout(f, 120); });
