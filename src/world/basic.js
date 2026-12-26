// Yer tutucu dünya: her pist kendi build()'ini yazana kadar.
import * as THREE from 'three'; import { buildRoad } from './road.js'; import { terrainHeight, terrainMesh } from '../core/terrain.js';
export function basicWorld(track, scene, { sky = '#8fd3ff', ground = '#6cbf4a', road = '#555a60' } = {}) { const g = new THREE.Group(); scene.add(g); scene.background = new THREE.Color(sky); scene.fog = new THREE.Fog(sky, 120, 700); const M = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide, ...o });
  g.add(buildRoad(track, { road: M(road), curb: M('#e33'), shoulder: M('#b9a36a'), wall: M('#eee'), skirt: M('#8a7350') })); const H = terrainHeight(track, (x, z) => 4 * Math.sin(x * .02) * Math.cos(z * .017) - 2); g.add(terrainMesh(track, H, { material: M(ground) }));
  g.add(new THREE.HemisphereLight('#fff', '#997', 1.6)); const sun = new THREE.DirectionalLight('#fff', 2.2); g.add(sun, sun.target);
  return { sun, sunDir: new THREE.Vector3(.5, .8, .3), update(dt, view) {}, dispose() { scene.remove(g); } }; }
