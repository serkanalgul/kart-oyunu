// Güçlerin görselleri. Dokusuz, tamamı örneklenmiş (InstancedMesh): kapsül camı, kapsül içi, ışıltı, göl, roket, balon, mıknatıs, boncuk, davul, yay, paraşüt; yalnız ekrandakiler çizilir.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const C = c => new THREE.Color(c);
/** Geometriye düz renk + dönüş katsayısı + ışıma yazar; hepsi indekssiz (birleştirilebilsin, yüzeyler köşeli olsun) */
function part(g, color, { spin = 0, glow = 0, flat = false, c2 = null } = {}) {
  g = g.index ? g.toNonIndexed() : g; if (flat) g.computeVertexNormals(); g.deleteAttribute('uv');
  const n = g.attributes.position.count, a = new Float32Array(n * 3), b = new Float32Array(n * 2), k = C(color), k2 = c2 ? C(c2) : k, q = new THREE.Color(); g.computeBoundingBox(); const y0 = g.boundingBox.min.y, h = g.boundingBox.max.y - y0 || 1;
  for (let i = 0; i < n; i++) { q.copy(k).lerp(k2, (g.attributes.position.getY(i) - y0) / h); a[i * 3] = q.r; a[i * 3 + 1] = q.g; a[i * 3 + 2] = q.b; b[i * 2] = spin; b[i * 2 + 1] = glow; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aFx', new THREE.BufferAttribute(b, 2)); return g;
}
const merge = l => { const g = mergeGeometries(l); l.forEach(x => x.dispose()); return g; };
const at = (g, x, y, z) => g.translate(x, y, z);

// --- Kapsül: uçları pahlı altıgen kristal tüp
function capsuleShell() { const p = [[.02, -.8], [.52, -.68], [.78, -.4], [.78, .4], [.52, .68], [.02, .8]].map(a => new THREE.Vector2(...a)); const g = new THREE.LatheGeometry(p, 6).toNonIndexed(); g.computeVertexNormals(); return g; }
function capsuleCore() { const l = [];
  for (const d of [-1, 1]) { const cap = new THREE.CylinderGeometry(d > 0 ? .3 : .58, d > 0 ? .58 : .3, .17, 6, 1); l.push(part(at(cap, 0, d * .73, 0), '#ffb01f', { flat: true, glow: .25, c2: '#ffe27a' })); l.push(part(at(new THREE.CylinderGeometry(.17, .17, .14, 6), 0, d * .86, 0), '#ff4d8d', { flat: true, glow: .3 })); }
  // Ortadaki parıltı: iç içe iki uzun kristal + çevresinde dönen üç renkli boncuk
  const gem = new THREE.OctahedronGeometry(.36, 0); gem.scale(.9, 1.25, .9); l.push(part(gem, '#ff7a00', { flat: true, spin: -2.6, glow: .85, c2: '#ffc400' }));
  ['#ff4d8d', '#ffd23c', '#35f0b0'].forEach((c, i) => { const a = i * 2.0944; l.push(part(at(new THREE.IcosahedronGeometry(.13, 1), Math.cos(a) * .45, Math.sin(a * 1.5) * .2, Math.sin(a) * .45), c, { spin: 2.1, glow: .75 })); });
  const ring = new THREE.TorusGeometry(.45, .028, 5, 24); ring.rotateX(Math.PI / 2 + .35); l.push(part(ring, '#9ff4ff', { spin: 2.1, glow: .8 }));
  return merge(l); }
// --- Havai fişek roketi (burun +z)
function rocketGeo() { const l = [], R = g => g.rotateX(Math.PI / 2);
  const stripes = ['#ff3d7f', '#ffffff', '#ff3d7f', '#ffffff', '#ff3d7f']; stripes.forEach((c, i) => l.push(part(at(R(new THREE.CylinderGeometry(.27, .27, .2, 12, 1, i > 0 && i < 4)), 0, 0, -.4 + i * .2), c, { glow: .12 })));
  l.push(part(at(R(new THREE.ConeGeometry(.36, .62, 12)), 0, 0, .81), '#ffc21f', { glow: .15 })); l.push(part(at(R(new THREE.SphereGeometry(.09, 8, 6)), 0, 0, 1.12), '#ff3d7f', { glow: .3 }));
  l.push(part(at(R(new THREE.CylinderGeometry(.045, .045, 1.5, 6)), 0, -.29, -.85), '#c98a4a')); l.push(part(at(R(new THREE.CylinderGeometry(.2, .27, .12, 12)), 0, 0, -.56), '#3a2a66'));
  for (let i = 0; i < 3; i++) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(.42, -.4); s.lineTo(.42, -.78); s.lineTo(0, -.5); const f = new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false }); f.translate(.24, .05, -.025); f.rotateX(Math.PI / 2); f.rotateZ(i * 2.0944 + Math.PI / 2); l.push(part(f, '#35d8ff', { glow: .15, flat: true })); }
  return merge(l); }
// --- Nal mıknatıs (kutuplar +z yönünde)
function magnetGeo() { const l = [], arc = new THREE.TorusGeometry(.36, .135, 8, 20, Math.PI); arc.rotateX(-Math.PI / 2); arc.rotateY(0); l.push(part(arc, '#12c98c', { glow: .2 }));
  for (const d of [-1, 1]) { l.push(part(at(new THREE.CylinderGeometry(.135, .135, .22, 8).rotateX(Math.PI / 2), d * .36, 0, .1), '#12c98c', { glow: .2 })); l.push(part(at(new THREE.CylinderGeometry(.145, .145, .2, 8).rotateX(Math.PI / 2), d * .36, 0, .31), '#ffffff', { glow: .35 })); }
  return merge(l); }

// --- Nazar boncuğu: iç içe diskler, iki yüzü de +z/-z'ye bakar
function beadGeo() { const l = []; [[.33, .12, '#1238c8'], [.23, .16, '#ffffff'], [.165, .19, '#4fc3ff'], [.085, .22, '#0b1033']].forEach(([r, d, c]) => l.push(part(new THREE.CylinderGeometry(r, r, d, 18).rotateX(Math.PI / 2), c, { glow: .35 }))); return merge(l); }
// --- Davul: kırmızı gövde, altın çember, zikzak ip
function drumGeo() { const l = [part(new THREE.CylinderGeometry(.5, .5, .56, 16), '#e0362c', { glow: .15 })]; for (const d of [-1, 1]) { l.push(part(at(new THREE.CylinderGeometry(.55, .55, .1, 16), 0, d * .27, 0), '#ffc21f', { glow: .25 })); l.push(part(at(new THREE.CylinderGeometry(.47, .47, .04, 16), 0, d * .325, 0), '#fff3dc', { glow: .3 })); }
  for (let i = 0; i < 12; i++) { const g = new THREE.BoxGeometry(.035, .5, .035); g.rotateZ(i & 1 ? .5 : -.5); g.translate(0, 0, .5); g.rotateY(i * Math.PI / 6); l.push(part(g, '#fff3dc', { glow: .2 })); }
  for (const d of [-1, 1]) { const s = new THREE.CylinderGeometry(.035, .035, .7, 6); s.rotateZ(d * 1.05); s.translate(d * .38, .62, 0); l.push(part(s, '#c98a4a')); l.push(part(at(new THREE.SphereGeometry(.085, 8, 6), d * .1, .44, 0), '#ffe27a', { glow: .3 })); } return merge(l); }
// --- Yay: üstü 0,5'te, altı -0,5'te
function springGeo() { class Coil extends THREE.Curve { getPoint(t, o = new THREE.Vector3()) { const a = t * Math.PI * 8; return o.set(Math.cos(a) * .42, t - .5, Math.sin(a) * .42); } } return merge([part(new THREE.TubeGeometry(new Coil(), 64, .06, 6), '#35d8ff', { glow: .35, c2: '#ffd23c' }), part(at(new THREE.CylinderGeometry(.52, .52, .08, 14), 0, -.5, 0), '#ff3d7f', { glow: .2 })]); }
// --- Paraşüt: dilimli kubbe -z yönünde açılır, ipler orijinde toplanır
function chuteGeo() { const l = [], N = 10, col = ['#ff4a2a', '#fff3dc']; for (let i = 0; i < N; i++) for (const back of [0, 1]) { const g = new THREE.SphereGeometry(1.25 - back * .03, 2, 5, i / N * Math.PI * 2, Math.PI * 2 / N, 0, Math.PI * .44); if (back) { const x = g.index.array; for (let j = 0; j < x.length; j += 3) { const q = x[j]; x[j] = x[j + 1]; x[j + 1] = q; } const n = g.attributes.normal.array; for (let j = 0; j < n.length; j++) n[j] *= -1; } l.push(part(g, col[i & 1], { glow: .22 })); }
  const y0 = 1.25 * Math.cos(Math.PI * .44), r0 = 1.25 * Math.sin(Math.PI * .44); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, A = new THREE.Vector3(Math.sin(a) * r0, y0, Math.cos(a) * r0), B = new THREE.Vector3(0, -1.5, 0), d = B.clone().sub(A), g = new THREE.CylinderGeometry(.014, .014, d.length(), 4); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); l.push(part(g, '#fff3dc', { glow: .3 })); }
  const g = merge(l); g.translate(0, 1.5, 0); g.rotateX(-Math.PI / 2 + .1); return g; }
const FOGV = '\n#include <fog_pars_vertex>\n', FOGF = '\n#include <common>\n#include <fog_pars_fragment>\n', OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n';
// toneMapped:false → ACES renkleri soldurmasın; güçler her pistte aynı canlılıkta
const mat = (vertexShader, fragmentShader, u, o = {}) => { const m = new THREE.ShaderMaterial({ uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog) }, vertexShader, fragmentShader, fog: true, toneMapped: false, ...o }); Object.assign(m.uniforms, u); return m; };

const solidV = `attribute vec2 aFx; varying vec3 vC,vN,vV; varying float vG; uniform float uT; ${FOGV}
void main(){ float a=uT*aFx.x, c=cos(a), s=sin(a); mat3 R=mat3(c,0.,-s, 0.,1.,0., s,0.,c); mat3 M=mat3(modelMatrix)*mat3(instanceMatrix); vec4 wp=modelMatrix*instanceMatrix*vec4(R*position,1.);
 vN=normalize(M*(R*normal)); vV=cameraPosition-wp.xyz; vC=color; vG=aFx.y; vec4 mvPosition=viewMatrix*wp; gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`;
const solidF = `varying vec3 vC,vN,vV; varying float vG; uniform vec3 uSun; ${FOGF}
void main(){ vec3 n=normalize(vN), v=normalize(vV); float d=max(dot(n,uSun),0.), h=.5+.5*n.y, sp=pow(max(dot(reflect(-uSun,n),v),0.),24.), rim=pow(1.-max(dot(n,v),0.),3.);
 vec3 c=vC*(mix(.3,.62,h)+d*.6); c=mix(c,vC*(1.05+1.6*smoothstep(.76,.86,vG)),vG); c+=sp*.4+rim*vC*.5; gl_FragColor=vec4(c,1.);
 ${OUT} }`;
const shellV = `varying vec3 vN,vV,vL; varying float vK; ${FOGV}
void main(){ vec4 wp=modelMatrix*instanceMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal); vV=cameraPosition-wp.xyz; vL=position; vK=instanceMatrix[3].x*.31+instanceMatrix[3].z*.17; vec4 mvPosition=viewMatrix*wp; gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`;
// Cam: kenar parlaması, yüzeyde gezinen ışık bandı, köşe çizgileri, açıya göre renk değişimi
const shellF = `varying vec3 vN,vV,vL; varying float vK; uniform float uT; uniform vec3 uSun; ${FOGF}
void main(){ vec3 n=normalize(vN), v=normalize(vV); float ndv=abs(dot(n,v)), f=pow(1.-ndv,2.2); float hue=vK+ndv*2.6+uT*.35+vL.y*.9;
 vec3 ir=.5+.5*cos(6.2831*(hue*.16+vec3(.52,.36,.12))); vec3 base=mix(vec3(.0,.3,.95),vec3(.42,.08,.95),.5+.5*sin(hue*1.3));
 float ang=atan(vL.z,vL.x)/6.2831*6., e=abs(fract(ang)-.5)*2.; float edge=smoothstep(.88,.97,e)*.9+smoothstep(.045,.0,abs(abs(vL.y)-.4))*.8;
 float band=smoothstep(.09,.0,abs(fract(vL.y*.42+vL.x*.18-uT*.38+vK)-.5)-.02); float sp=pow(max(dot(reflect(-uSun,n),v),0.),20.);
 vec3 c=base*.8+ir*f*.45*vec3(.6,.8,1.)+edge*vec3(.25,.75,1.)+band*vec3(.35,.5,.6)+sp*1.2; float a=clamp(.36+f*.5+edge*.5+band*.12+sp,0.,.96)*smoothstep(1.5,5.5,length(vV)); gl_FragColor=vec4(c,a);
 ${OUT} }`;
const bubF = `varying vec3 vN,vV,vL; varying float vK; uniform float uT; uniform vec3 uSun; ${FOGF}
void main(){ vec3 n=normalize(vN), v=normalize(vV); float ndv=max(dot(n,v),0.), f=pow(1.-ndv,2.1); float h=ndv*3.+sin(vL.x*2.+uT*1.3)*.5+sin(vL.y*3.-uT*1.7)*.4;
 vec3 ir=.5+.5*cos(6.2831*(h*.33+vec3(0.,.33,.67))); float sp=pow(max(dot(reflect(-normalize(vec3(.4,.8,-.3)),n),v),0.),60.)+pow(max(dot(reflect(-uSun,n),v),0.),40.);
 vec3 c=mix(vec3(.05,.5,1.),ir,.38)*(.6+f*.9)+sp*1.5; gl_FragColor=vec4(c,clamp(f*1.35+.15+sp*.9+smoothstep(.55,.62,sin(h*4.+uT))*.03,0.,.95)*vK);
 ${OUT} }`;
const poolV = `varying vec2 vP; varying vec3 vW; varying float vK; attribute float aLife; varying float vF; ${FOGV}
void main(){ vP=position.xz; vK=instanceMatrix[3].x+instanceMatrix[3].z; vF=aLife; vec4 wp=modelMatrix*instanceMatrix*vec4(position,1.); vW=wp.xyz; vec4 mvPosition=viewMatrix*wp; gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`;
// Demli çay gölü: dalgalı kenar, koyu dudak, kayan gökyüzü yansıması
const poolF = `varying vec2 vP; varying vec3 vW; varying float vK,vF; uniform float uT; uniform vec3 uSun; ${FOGF}
void main(){ float a=atan(vP.y,vP.x), r=length(vP), e=.8+.09*sin(a*3.+vK)+.06*sin(a*5.-vK*1.7)+.035*sin(a*9.+vK*.7); float d=e-r; if(d<0.) discard;
 vec2 g=vec2(cos(vP.x*7.+uT*1.7+vK)+.6*cos(vP.y*11.-uT*2.1),sin(vP.y*8.-uT*1.4)+.6*sin(vP.x*12.+uT*1.9))*.07; float lip=smoothstep(.13,.0,d); vec3 n=normalize(vec3(g.x+vP.x*lip*1.3,1.,g.y+vP.y*lip*1.3)), v=normalize(cameraPosition-vW);
 float fr=pow(1.-max(dot(n,v),0.),3.), sp=pow(max(dot(reflect(-uSun,n),v),0.),90.), w=smoothstep(.72,.95,sin(vP.x*5.+vP.y*3.+g.x*22.+uT)*.5+.5);
 vec3 c=mix(vec3(.5,.07,.0),vec3(.13,.012,.0),smoothstep(.0,.4,d)); c=mix(c,vec3(.95,.3,.02),lip*.6); c+=fr*vec3(.8,.4,.2)*.3+sp*2.+w*vec3(.9,.4,.15)*.16; gl_FragColor=vec4(c,smoothstep(0.,.03,d)*.95*vF);
 ${OUT} }`;
// Işıltı: kameraya dönük leke / halka / kıvılcım (aP.w) ya da yere yatık halka (aP.w=3, 4)
const glowV = `attribute vec4 aP,aC; attribute float aS; varying vec2 vU; varying vec4 vC; varying float vT; ${FOGV}
void main(){ vU=position.xy*2.; vC=aC; vT=aP.w; vec4 mvPosition; if(aP.w>2.5) mvPosition=viewMatrix*vec4(aP.xyz+vec3(position.x,0.,position.y)*aS,1.); else { mvPosition=viewMatrix*vec4(aP.xyz,1.); mvPosition.xy+=position.xy*aS; if(aP.w<.5) mvPosition.xyz*=1.+.22*aS/max(1.,length(mvPosition.xyz)); } gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`;
const glowF = `varying vec2 vU; varying vec4 vC; varying float vT; ${FOGF}
void main(){ float r=length(vU), a; if(vT<.5) a=pow(max(1.-r,0.),2.2); else if(vT<1.5) a=smoothstep(.2,.0,abs(r-.78)); else if(vT<2.5){ vec2 u=abs(vU); a=max(0.,1.-r)*(.02/(u.x*u.y+.02)); a=min(a,1.); } else { vec2 q=abs(vU); float h=max(q.x*.866+q.y*.5,q.y); a=vT>3.5?smoothstep(.07,.0,abs(h-.74)):smoothstep(.1,.0,abs(h-.74))+smoothstep(.74,.2,h)*.45; }
 if(a<.004) discard; float core=pow(a,3.)*(vT>1.5&&vT<2.5?.8:vT<.5?.3:0.); a*=vC.a; vec3 q=mix(vC.rgb*vC.rgb,vec3(1.),core); gl_FragColor=vec4(q*a,a*.8);
 ${OUT.replace('#include <fog_fragment>', '#ifdef USE_FOG\n gl_FragColor.rgb*=1.-smoothstep(fogNear,fogFar,vFogDepth);\n#endif')} }`;

export function createItemVisuals(scene, sunDir, { capsules, karts }) {
  const root = new THREE.Group(); root.name = 'gucler'; scene.add(root); const uT = { value: 0 }, uSun = { value: sunDir.clone().normalize() }, U = { uT, uSun };
  const inst = (g, m, n, name, order = 0) => { const o = new THREE.InstancedMesh(g, m, Math.max(1, n)); o.name = name; o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.count = 0; o.visible = false; o.renderOrder = order; root.add(o); return o; };
  const solid = mat(solidV, solidF, U, { vertexColors: true }), glass = { transparent: true, depthWrite: false };
  const v = { root, uT, MAX_POOL: 16, MAX_ROCKET: 12, MAX_GLOW: 260,
    core: inst(capsuleCore(), solid, capsules, 'kapsulIci'), shell: inst(capsuleShell(), mat(shellV, shellF, U, glass), capsules, 'kapsulCam', 3),
    pool: inst(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), mat(poolV, poolF, U, { ...glass, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), 16, 'gol', 1),
    rocket: inst(rocketGeo(), solid, 12, 'roket'), bubble: inst(new THREE.IcosahedronGeometry(1, 4), mat(shellV.replace('varying vec3 vN', 'attribute float aFade; varying vec3 vN').replace(/vK=[^;]*;/, 'vK=aFade;'), bubF, U, glass), karts, 'balon', 4), magnet: inst(magnetGeo(), solid, karts, 'miknatis'),
    bead: inst(beadGeo(), solid, karts * 3, 'nazar'), drum: inst(drumGeo(), solid, karts, 'davul'), spring: inst(springGeo(), solid, karts, 'yay'), chute: inst(chuteGeo(), solid, karts, 'parasut') };
  v.life = new THREE.InstancedBufferAttribute(new Float32Array(16), 1).setUsage(THREE.DynamicDrawUsage); v.pool.geometry.setAttribute('aLife', v.life);
  v.fade = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, karts)).fill(1), 1).setUsage(THREE.DynamicDrawUsage); v.bubble.geometry.setAttribute('aFade', v.fade);
  const n = v.MAX_GLOW, gg = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); gg.index = q.index; gg.setAttribute('position', q.attributes.position); const A = (k, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage); gg.setAttribute(k, a); return a; };
  v.gP = A('aP', 4); v.gC = A('aC', 4); v.gS = A('aS', 1); gg.instanceCount = 0; const gm = new THREE.Mesh(gg, mat(glowV, glowF, U, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); gm.frustumCulled = false; gm.renderOrder = 5; gm.name = 'isilti'; root.add(gm);
  let gn = 0; v.glowStart = () => { gn = 0; };
  /** type: 0 leke, 1 halka, 2 kıvılcım, 3 yerde altıgen, 4 yerde altıgen halka */
  v.glow = (x, y, z, size, r, g, b, a, type = 0) => { if (gn >= n || a <= .003) return; v.gP.setXYZW(gn, x, y, z, type); v.gC.setXYZW(gn, r, g, b, a); v.gS.array[gn] = size; gn++; };
  v.glowEnd = () => { gg.instanceCount = gn; gm.visible = gn > 0; for (const a of [v.gP, v.gC, v.gS]) { a.clearUpdateRanges(); a.addUpdateRange(0, gn * a.itemSize); a.needsUpdate = true; } };
  v.commit = (m, c) => { m.count = c; m.visible = c > 0; if (c) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, c * 16); m.instanceMatrix.needsUpdate = true; } };
  v.dispose = () => { scene.remove(root); const ms = new Set(); root.traverse(o => { o.geometry?.dispose(); if (o.material) ms.add(o.material); o.dispose?.(); }); ms.forEach(m => m.dispose()); };
  return v;
}
