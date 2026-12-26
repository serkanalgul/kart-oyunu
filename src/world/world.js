// Pist tanımlarını yükler, dünyayı kurar.
import * as col from './tracks/col.js'; import * as dag from './tracks/dag.js'; import * as neon from './tracks/neon.js'; import * as kar from './tracks/kar.js';
export const TRACKS = { col, dag, neon, kar };
export const trackDef = id => TRACKS[id].def;
/** quality: 'low'|'mid'|'high' */
export function createWorld(track, scene, ctx) { return TRACKS[track.id].build(track, scene, ctx); }
