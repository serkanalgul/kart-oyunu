// Ortak malzemeler: zemin (boyalı harita + kaya katmanı), prop (köşe rengi + atlas + rüzgâr), yol. Yönlü güneş pusu her birinde aynı.
import * as THREE from 'three';
export const disp = h => { const c = new THREE.Color(h).getRGB({}, THREE.SRGBColorSpace); return new THREE.Vector3(c.r, c.g, c.b); }; // ekran uzayı renk
export const HAZE = /* glsl */`
uniform vec3 uSunDir, uHaze, uFogC; uniform float uFogK, uFogMax;
vec3 hazeCol(vec3 d){ float a = max(dot(d, uSunDir), 0.); return mix(uFogC, uHaze, a*a*a*.75); }`;
export function shared({ sunDir, fog, haze, fogK, fogMax = 1, detail, ground, shade, strata, strataH = 24, map }) {
  return { uTime: { value: 0 }, uSC: { value: new THREE.Vector3(0, 0, 1e4) }, uSunDir: { value: sunDir }, uHaze: { value: disp(haze) }, uFogC: { value: disp(fog) }, uFogK: { value: fogK }, uFogMax: { value: fogMax },
    uDetail: { value: detail }, uGround: { value: ground }, uShade: { value: shade }, uStrata: { value: strata }, uStrataH: { value: strataH }, uG: { value: new THREE.Vector4(map.x, map.z, 1 / map.size, 0) } };
}
/** Lambert malzemesine ortak eklemeler. body: ışıktan önce diffuseColor'u değiştiren GLSL; sway: rüzgâr */
export function patch(mat, U, key, { body = '', pars = '', sway = false, emis = '', inst = false, after = '' } = {}) {
  mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, U, mat.userData.uni ?? {});
    sh.vertexShader = `varying vec3 vWPos; varying vec3 vWN; uniform float uTime;\n` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
${sway ? `{ float sw = color.a; vec3 q = position;
 #ifdef KALABALIK
  q = instanceMatrix[3].xyz; float jp = max(0., sin(uTime*(5.+fract(q.x*7.3)*4.)+q.x*3.1+q.z*5.7)); transformed.y += jp*.22; transformed.x += sin(uTime*3.+q.z*4.)*.05*position.y; if (sw > .5) transformed.y += jp*.25*(sw-.5)*2.;
 #elif !defined(USE_INSTANCING)
  if (sw > .5) { float f = (sw-.5)*2.; float ph = uTime*7. - (q.x+q.z)*1.9 + q.y*.6; transformed.x += sin(ph)*.32*f; transformed.z += cos(ph*.9)*.32*f; transformed.y += sin(ph*.7)*.1*f; }
  else { float f = sw*2.; float g = .6+.4*sin(uTime*.6+q.x*.03+q.z*.021); transformed.x += (sin(uTime*1.7+q.x*.23+q.z*.17)+.35*sin(uTime*4.3+q.x*1.3))*.3*f*g; transformed.z += cos(uTime*1.4+q.z*.21+q.x*.11)*.22*f*g; }
 #endif
}` : ''}`).replace('#include <fog_vertex>', `#include <fog_vertex>
 vec4 wp_ = vec4(transformed, 1.);
 #ifdef USE_INSTANCING
 wp_ = instanceMatrix*wp_;
 #endif
 vWPos = (modelMatrix*wp_).xyz; vWN = objectNormal;`);
    if (inst) sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', `vColor = vec4(color.rgb*mix(vec3(1.), instanceColor, step(uv.x, .01)), 1.);`);
    sh.fragmentShader = `varying vec3 vWPos; varying vec3 vWN; uniform float uTime, uStrataH; uniform vec3 uSC; uniform vec4 uG; uniform sampler2D uDetail, uGround, uShade, uStrata;\n${HAZE}\n
float shadeAt(){ float s = texture2D(uShade, (vWPos.xz-uG.xy)*uG.z).g; float d = distance(vWPos.xz, uSC.xy); return mix(1., s, smoothstep(uSC.z*.72, uSC.z, d)); }
vec3 rockCol(vec3 n){ vec3 a = abs(n); float h = a.x > a.z ? vWPos.z : vWPos.x; vec4 d = texture2D(uDetail, vec2(h, vWPos.y*.55)*.052); vec4 e = texture2D(uDetail, vWPos.xz*.011+vWPos.y*.004);
 float y = vWPos.y + (e.g-.5)*4. + (d.g-.5)*.8; vec3 c = texture2D(uStrata, vec2(.5, y/uStrataH)).rgb; return c*(.62+.76*d.b)*(.86+.28*e.g); }
${pars}\n` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n${body}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${emis}`).replace('#include <fog_fragment>', `${after}
#ifdef USE_FOG
 { vec3 vd = normalize(vWPos - cameraPosition); float f = vFogDepth*uFogK; gl_FragColor.rgb = mix(gl_FragColor.rgb, hazeCol(vd), (1. - exp(-f*sqrt(f)))*uFogMax); }
#endif`); };
  mat.customProgramCacheKey = () => 'kitA-' + key; return mat;
}
export function groundMat(U, { slope = [.2, .34], grain = .5, macro = .35, scale = .16 } = {}) {
  return patch(new THREE.MeshLambertMaterial({ vertexColors: true }), U, `zemin${slope}${grain}${macro}${scale}`, { body: `
 { vec2 g = (vWPos.xz-uG.xy)*uG.z; vec3 c = texture2D(uGround, g).rgb; vec4 d1 = texture2D(uDetail, vWPos.xz*${scale.toFixed(3)}), d2 = texture2D(uDetail, vWPos.xz*.023+.3);
  float near = 1. - smoothstep(25., 120., distance(vWPos, cameraPosition));
  c *= 1. + (d1.r-.5)*${(grain * 2).toFixed(2)}*(.35+.65*near) + (d2.g-.5)*${macro.toFixed(2)};
  vec3 n = normalize(vWN); float r = smoothstep(${slope[0].toFixed(3)}, ${slope[1].toFixed(3)}, 1. - n.y + (d2.g-.5)*.16 + (d1.g-.5)*.1); r = max(r, vColor.a);
  if (r > .01) c = mix(c, rockCol(n), r);
  diffuseColor.rgb = c*vColor.rgb*shadeAt(); }` });
}
/** Kalabalık: gömlek rengi örnek renginden, ten kendi rengi (uv.x > .01) */
export function crowdMat(U) { const m = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), U, 'kalabalik', { sway: true, inst: true }); m.defines = { KALABALIK: 1 }; return m; }
/** fade: [a, b, yön] a..b metre arasında noktalı geçiş; yön 0: uzaklaşınca kaybolur, 1: uzaklaşınca belirir (aynı desenin tümleyeni) */
export function propMat(U, atlas, fade) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: atlas, side: THREE.DoubleSide }); if (fade) mat.userData.uni = { uFade: { value: new THREE.Vector3(...fade) } };
  return patch(mat, U, fade ? 'propF' : 'prop', { sway: true, pars: fade ? 'uniform vec3 uFade;' : '', body: `${fade ? `{ float f = smoothstep(uFade.x, uFade.y, distance(vWPos.xz, cameraPosition.xz)), n = .002 + .996*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); if ((n < f) != (uFade.z > .5)) discard; }` : ''}{ vec4 d = texture2D(uDetail, vec2(vWPos.x+vWPos.y*.71, vWPos.z+vWPos.y*.53)*.21); float s = texture2D(uShade, (vWPos.xz-uG.xy)*uG.z).g; diffuseColor.rgb *= (.8+.4*d.g)*(.88+.24*d.b); }` });
}
/** edge: yol kenarını zemin boyasıyla kaynaştırma genişliği (u), sheen: güneş parıltısı */
export function roadMat(U, map, { edge = .05, sheen = .16, tone = 1, sat = 1, line } = {}) {
  return patch(new THREE.MeshLambertMaterial({ map }), U, `yol${edge}${sheen}${tone}${sat}${line}`, { body: `
 { vec2 g = (vWPos.xz-uG.xy)*uG.z; vec4 d1 = texture2D(uDetail, vWPos.xz*.16), d2 = texture2D(uDetail, vWPos.xz*.027+.1);
  float e = 1. - abs(vMapUv.x-.5)*2.; float k = 1. - smoothstep(0., ${edge.toFixed(3)}, e - (d1.g-.42)*${(edge * 1.6).toFixed(3)});
  diffuseColor.rgb *= .84 + .32*d2.g + (d1.r-.5)*.16; vec3 gc = texture2D(uGround, g).rgb*(1.+(d1.r-.5)*.8); ${tone !== 1 || sat !== 1 ? `diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3,.59,.11))), diffuseColor.rgb, ${sat.toFixed(2)})*${tone.toFixed(2)};` : ''} diffuseColor.rgb = mix(diffuseColor.rgb, gc, k*.92);
  ${line ? `{ float a = ${line[0].toFixed(4)}, b = ${line[1].toFixed(4)}, w = fwidth(e) + .002, q = e + (d1.g-.5)*.012; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93,.87,.76), smoothstep(a-w, a+w, q)*(1.-smoothstep(b-w, b+w, q))*(.62+.38*smoothstep(.3,.55,d1.r))); }` : ''}
  diffuseColor.rgb *= shadeAt(); }`, emis: `{ vec3 vd = normalize(vWPos-cameraPosition); float sp = max(dot(reflect(vd, vec3(0.,1.,0.)), uSunDir), 0.); float fr = 1.+vd.y; totalEmissiveRadiance += vec3(1.,.93,.8)*pow(sp, 14.)*${sheen.toFixed(2)}*fr; }` });
}
