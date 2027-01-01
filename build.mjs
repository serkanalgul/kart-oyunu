// Yayın derlemesi: node build.mjs → dist/
import * as esbuild from 'esbuild'; import fs from 'node:fs'; import crypto from 'node:crypto';
fs.rmSync('dist', { recursive: true, force: true }); fs.mkdirSync('dist', { recursive: true });
const js = await esbuild.build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', target: ['es2020', 'safari15'], write: false, legalComments: 'none' });
const css = await esbuild.build({ entryPoints: ['css/style.css'], bundle: true, minify: true, target: ['safari15'], write: false, loader: { '.woff2': 'dataurl', '.woff': 'dataurl' } });
const put = (buf, ext) => { const n = `oyun-${crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8)}.${ext}`; fs.writeFileSync('dist/' + n, buf); return n; };
const j = put(js.outputFiles[0].contents, 'js'), c = put(css.outputFiles[0].contents, 'css');
let h = fs.readFileSync('index.html', 'utf8').replace(/<script type="importmap">.*?<\/script>/s, `<link rel="modulepreload" href="${j}">`).replace('css/style.css', c).replace('src="src/main.js"', `src="${j}"`);
fs.writeFileSync('dist/index.html', h); if (fs.existsSync('data')) fs.cpSync('data', 'dist/data', { recursive: true }); fs.cpSync('icons', 'dist/icons', { recursive: true }); fs.copyFileSync('manifest.webmanifest', 'dist/manifest.webmanifest'); fs.writeFileSync('dist/.nojekyll', '');
console.log(j, (js.outputFiles[0].contents.length / 1024 | 0) + ' KB', c, (css.outputFiles[0].contents.length / 1024 | 0) + ' KB');

// Köşeyi Dön (finans oyunu) aynı sitenin /kose/ adresinde, ayrı dosyalarla yayınlanır
fs.mkdirSync('dist/kose');
const kput = (buf, ext) => { const n = `kose-${crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8)}.${ext}`; fs.writeFileSync('dist/kose/' + n, buf); return n; };
const kj = kput((await esbuild.build({ entryPoints: ['kose/src/main.js'], bundle: true, minify: true, format: 'esm', target: ['es2020', 'safari15'], write: false, legalComments: 'none' })).outputFiles[0].contents, 'js');
const kc = kput((await esbuild.build({ entryPoints: ['kose/stil.css'], bundle: true, minify: true, target: ['safari15'], write: false, loader: { '.woff2': 'dataurl' } })).outputFiles[0].contents, 'css');
fs.writeFileSync('dist/kose/index.html', fs.readFileSync('kose/index.html', 'utf8').replace(/<script type="importmap">.*?<\/script>/s, `<link rel="modulepreload" href="${kj}">`).replace('stil.css', kc).replace('src="src/main.js"', `src="${kj}"`));
fs.cpSync('kose/ikon', 'dist/kose/ikon', { recursive: true }); fs.copyFileSync('kose/manifest.webmanifest', 'dist/kose/manifest.webmanifest'); console.log('kose', kj, kc);
