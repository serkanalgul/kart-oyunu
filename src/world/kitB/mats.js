// Ortak malzemeler: köşe ışığı/glow'lu Lambert, ıslak zemin aynası, hale, gökyüzüyle kaynaşan yönlü sis.
import * as THREE from 'three';
/** Pist boyunca paylaşılan uniform'lar. Sis renkleri ekran (sRGB) uzayında: gökyüzüyle birebir aynı. */
export function shared({ fog, density, sunDir, sunFog, sunFogK = .6, sunFogP = 6 }) {
  const srgb = h => { const c = new THREE.Color(h); c.convertLinearToSRGB(); return new THREE.Vector3(c.r, c.g, c.b); };
  return { uT: { value: 0 }, uFogC: { value: srgb(fog) }, uFogD: { value: density }, uSunDir: { value: sunDir }, uSunFog: { value: srgb(sunFog) }, uSunK: { value: new THREE.Vector2(sunFogK, sunFogP) }, srgb };
}
export const FOG_GLSL = `uniform float uT; uniform vec3 uFogC,uSunDir,uSunFog; uniform float uFogD; uniform vec2 uSunK;
vec3 horizonCol(vec3 d){ return mix(uFogC,uSunFog,uSunK.x*pow(max(dot(normalize(vec3(d.x,0.,d.z)+1e-5),normalize(vec3(uSunDir.x,0.,uSunDir.z))),0.),uSunK.y)); }
vec3 applyFog(vec3 c,vec3 wp,float k){ vec3 v=wp-cameraPosition; float d=length(v); float f=1.-exp(-uFogD*uFogD*d*d*k); return mix(c,horizonCol(v/d),f); }
float glowA(float a,vec3 wp){ if(a>=8.){ a-=8.; a*=.25+.75*smoothstep(.0,.3,abs(fract(uT*1.1-(wp.x+wp.z)*.045)-.5)-.12);} else if(a>=4.){ a-=4.; a*=.3+.7*step(.45,fract(uT*1.7+floor(wp.x*.13+wp.z*.17)*.37)); } return a; }`;
export const shFrag = U => ({ uT: U.uT, uFogC: U.uFogC, uFogD: U.uFogD, uSunDir: U.uSunDir, uSunFog: U.uSunFog, uSunK: U.uSunK });
/** kind 'solid': renk=albedo, alfa=glow. 'road': renk=o noktaya düşen lamba ışığı, alfa>0 ise şerit ışığı. extra: {pars, diffuse, emissive, vertex} GLSL ekleri */
export function patch(mat, U, kind, extra = {}, key = '') {
  mat.vertexColors = true; mat.fog = false;
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, shFrag(U), extra.uniforms ?? {}); mat.userData.shader = s;
    s.vertexShader = `varying vec3 vWP; uniform float uT; ${extra.vpars ?? ''}\n` + s.vertexShader.replace('#include <project_vertex>', `${extra.vertex ?? ''}\n#include <project_vertex>\n{ vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n q=instanceMatrix*q;\n#endif\n vWP=(modelMatrix*q).xyz; }`);
    let f = s.fragmentShader; f = f.replace('#include <color_fragment>', (kind === 'road' ? '' : 'diffuseColor.rgb*=vColor.rgb;\n') + (extra.diffuse ?? ''));
    f = f.replace('#include <emissivemap_fragment>', (kind === 'road' ? 'totalEmissiveRadiance=vColor.a>.02?vColor.rgb*glowA(vColor.a,vWP):diffuseColor.rgb*vColor.rgb;' : `totalEmissiveRadiance=vec3(0.);\n#ifdef USE_EMISSIVEMAP\n totalEmissiveRadiance+=texture2D(emissiveMap,vEmissiveMapUv).rgb*emissive;\n#endif\n totalEmissiveRadiance+=vColor.rgb*glowA(vColor.a,vWP);`) + (extra.emissive ?? ''));
    f = f.replace('#include <fog_fragment>', 'gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vWP,' + (extra.fogK ?? '1.') + ');');
    s.fragmentShader = `varying vec3 vWP; ${FOG_GLSL}\n${extra.pars ?? ''}\n` + f; };
  mat.customProgramCacheKey = () => 'kitB-' + kind + key; return mat;
}
/** Işıklı tabela (atlas), köşe rengi çarpanı; alfa>=4 yanıp söner */
export function signMaterial(map, U, { side = THREE.FrontSide } = {}) {
  return new THREE.ShaderMaterial({ uniforms: { map: { value: map }, ...shFrag(U) }, side, vertexColors: true,
    vertexShader: `varying vec2 vUv; varying vec4 vC; varying vec3 vWP; void main(){ vUv=uv; vC=color; vWP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.); }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec4 vC; varying vec3 vWP; ${FOG_GLSL}\n void main(){ vec4 t=texture2D(map,vUv); if(t.a<.4) discard; gl_FragColor=vec4(t.rgb*vC.rgb*(vC.a>=4.?glowA(vC.a,vWP):1.),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vWP,.6); }` });
}
/** Islak zemin yansıması: aynalanmış geometri yalnız önceden çizilmiş zeminin ARKASINDA kalan yerde toplanır. */
export function mirrorMaterial(map, noise, U, { k = 1, mode = 'sign' } = {}) {
  const m = new THREE.ShaderMaterial({ uniforms: { map: { value: map }, noise: { value: noise }, uK: { value: k }, ...shFrag(U) }, vertexColors: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, depthFunc: THREE.GreaterDepth,
    vertexShader: `attribute float gy; varying vec2 vUv; varying vec4 vC; varying vec3 vWP; varying float vG; void main(){ vUv=uv; vC=color; vG=gy; vWP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D map,noise; uniform float uK; varying vec2 vUv; varying vec4 vC; varying vec3 vWP; varying float vG; ${FOG_GLSL}
    void main(){ vec3 ray=vWP-cameraPosition; float t=(cameraPosition.y-vG)/max(.01,cameraPosition.y-vWP.y); vec3 g=cameraPosition+ray*clamp(t,0.,1.); float gd=length(g-cameraPosition), depth=max(0.,vG-vWP.y);
     vec3 n=texture2D(noise,g.xz*.021).rgb, n2=texture2D(noise,g.xz*vec2(.11,.09)+n.r*.1).rgb; float wet=smoothstep(.40,.62,n.r*.6+n2.g*.4); vec3 d=normalize(ray); float fr=pow(1.-min(1.,abs(d.y)),4.);
     vec3 c=${mode === 'sign' ? 'texture2D(map,vUv+(n2.bg-.5)*vec2(.012,.05),1.5+gd*.02).rgb*vC.rgb*(vC.a>=4.?glowA(vC.a,vWP):1.)' : mode === 'city' ? '(texture2D(map,vUv+(n2.bg-.5)*vec2(.01,.03),1.5).rgb*.9*step(vC.a,.01)+vC.rgb*glowA(vC.a,vWP))' : 'vC.rgb'};
     float k=uK*fr*(.30+.70*wet)*(.65+.7*n2.b)/(1.+depth*.05); k*=exp(-gd*gd*.00006); gl_FragColor=vec4(min(c,vec3(1.6))*k,1.);\n#include <colorspace_fragment>\n gl_FragColor.rgb*=gl_FragColor.rgb*.9; }` }); return m;
}
/** Kameraya dönük parlak haleler. Halos.add ile doldurulur. */
export class Halos {
  constructor() { this.c = []; this.k = []; this.col = []; this.g = []; this.i = []; }
  /** p dünya, r yarıçap, col [r,g,b] doğrusal parlaklık, sx yatay oran */
  add(x, y, z, r, col, k = 1, { sx = 1, gy = 0, mode = 0 } = {}) { const b = this.c.length / 3; for (const [a, e] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.c.push(x, y, z); this.k.push(a * r * sx, e * r, mode); this.col.push(col[0] * k, col[1] * k, col[2] * k); this.g.push(gy); } this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  mesh(U, noise, mirror = false, k = 1) {
    if (!this.i.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.c), 3)); g.setAttribute('corner', new THREE.BufferAttribute(new Float32Array(this.k), 3)); g.setAttribute('col', new THREE.BufferAttribute(new Float32Array(this.col), 3)); g.setAttribute('gy', new THREE.BufferAttribute(new Float32Array(this.g), 1)); g.setIndex(this.i);
    const m = new THREE.ShaderMaterial({ uniforms: { noise: { value: noise }, uK: { value: k }, ...shFrag(U) }, blending: THREE.AdditiveBlending, depthWrite: false, transparent: !mirror, depthFunc: mirror ? THREE.GreaterDepth : THREE.LessEqualDepth, defines: mirror ? { MIR: 1 } : {},
      vertexShader: `attribute vec3 corner,col; attribute float gy; varying vec3 vC,vWP; varying vec2 vP; varying float vG; uniform float uT; void main(){ vC=col; vP=sign(corner.xy); vec3 p=position; vec2 k=corner.xy; vG=gy;\n#ifdef MIR\n p.y=2.*gy-p.y; k.y*=3.2; k.x*=.75;\n#endif\n if(corner.z>.5) vC*=.35+.65*step(.5,fract(uT*(.6+corner.z*.1)+p.x*.37+p.z*.13));
       vec4 v=viewMatrix*vec4(p,1.); v.xy+=k;\n#ifndef MIR\n v.xyz*=1.-min(.5,.8/max(1.,-v.z));\n#endif\n vWP=(inverse(viewMatrix)*v).xyz; gl_Position=projectionMatrix*v; }`,
      fragmentShader: `varying vec3 vC,vWP; varying vec2 vP; varying float vG; uniform sampler2D noise; uniform float uK; ${FOG_GLSL}\n void main(){ float r=length(vP); if(r>1.) discard; float a=1.-r; a=a*a*(.35+.65*a)+.9*smoothstep(.16,.0,r); vec3 v=vWP-cameraPosition; float d=length(v); float f=exp(-uFogD*uFogD*d*d*.35);\n#ifdef MIR\n float t=(cameraPosition.y-vG)/max(.01,cameraPosition.y-vWP.y); vec3 g=cameraPosition+v*clamp(t,0.,1.); vec3 n=texture2D(noise,g.xz*.021).rgb,n2=texture2D(noise,g.xz*vec2(.13,.1)).rgb; a*=(.25+.75*smoothstep(.38,.62,n.r*.6+n2.g*.4))*(.5+n2.b);\n#endif\n gl_FragColor=vec4(vC*a*f*uK,1.); }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = mirror ? -2 : 5; o.name = mirror ? 'haleAyna' : 'hale'; o.matrixAutoUpdate = false; return o;
  }
}
/** Gökyüzü kubbesi; body: vec3 sky(vec3 d) ekran uzayında renk döndürür */
export function skyDome(U, noise, body, uniforms = {}) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { noise: { value: noise }, ...shFrag(U), ...uniforms }, vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; gl_Position.z*=.999999; }`, fragmentShader: `varying vec3 vD; uniform sampler2D noise; ${FOG_GLSL}\n${body}\nvoid main(){ vec3 d=normalize(vD); gl_FragColor=vec4(sky(d),1.); gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), m); o.frustumCulled = false; o.renderOrder = 2; o.name = 'gok'; o.matrixAutoUpdate = false; return o;
}
/** Gökyüzünden küçük ortam haritası (araç boyaları parlasın) */
export function envFrom(renderer, sky, scene, intensity) { try { const s = new THREE.Scene(), o = sky.clone(); s.add(o); const p = new THREE.PMREMGenerator(renderer), rt = p.fromScene(s, 0, .1, 100, { size: 64 }); p.dispose(); scene.environment = rt.texture; scene.environmentIntensity = intensity; return rt; } catch (e) { return null; } }
