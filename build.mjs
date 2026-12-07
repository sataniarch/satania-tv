import esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.dirname(fileURLToPath(import.meta.url)), W = (p) => path.join(root, 'web', p);
const args = process.argv.slice(2), has = (n) => args.includes('--' + n), val = (n) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : null; };
const out = path.resolve(root, val('out') || (has('android') ? 'android/app/src/main/assets/www' : 'dist'));
const b64 = (p) => fs.readFileSync(p).toString('base64');
const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;

if (has('seed')) {
  const dir = path.resolve(val('seed'));
  for (const f of ['meditations.json', 'webarchive.json', 'durations.json']) fs.copyFileSync(path.join(dir, f), W('seed/' + f));
  console.log('seed refreshed from', dir); process.exit(0);
}

async function bundle() {
  const js = (await esbuild.build({ entryPoints: [W('src/app.js')], bundle: true, minify: true, target: ['es2017'], format: 'iife', write: false, define: { __APP_VERSION__: JSON.stringify(version) } })).outputFiles[0].text;
  const css = (await esbuild.transform(fs.readFileSync(W('app.css'), 'utf8'), { loader: 'css', minify: true, target: 'chrome61' })).code;
  const icons = fs.readFileSync(W('icons.html'), 'utf8');
  return { js, css, html: fs.readFileSync(W('index.html'), 'utf8').replace('{{ICONS}}', icons) };
}

async function buildMulti() {
  const { js, css, html } = await bundle();
  fs.rmSync(out, { recursive: true, force: true });
  for (const d of ['fonts', 'img', 'seed']) { fs.mkdirSync(path.join(out, d), { recursive: true }); for (const f of fs.readdirSync(W(d))) fs.copyFileSync(W(d + '/' + f), path.join(out, d, f)); }
  fs.writeFileSync(path.join(out, 'app.js'), js); fs.writeFileSync(path.join(out, 'app.css'), css); fs.writeFileSync(path.join(out, 'index.html'), html);
  console.log('built', out, (js.length / 1024).toFixed(0) + ' KB js');
}

async function buildSingle() {
  const { js, css, html } = await bundle();
  const css2 = css.replace(/url\(fonts\/([\w-]+\.woff2)\)/g, (m, f) => 'url(data:font/woff2;base64,' + b64(W('fonts/' + f)) + ')');
  const seed = { m: fs.readFileSync(W('seed/meditations.json'), 'utf8'), a: fs.readFileSync(W('seed/webarchive.json'), 'utf8'), d: fs.readFileSync(W('seed/durations.json'), 'utf8') };
  const pre = 'window.__LOGO="data:image/webp;base64,' + b64(W('img/logo.webp')) + '";window.__SEED=' + JSON.stringify(seed).replace(/</g, '\\u003c') + ';';
  const page = html.replace('<link rel="stylesheet" href="app.css">', '<style>' + css2 + '</style>')
    .replace('<script src="app.js"></script>', () => '<script>' + pre + js.replace(/<\/script/gi, '<\\/script') + '</script>');
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'satania-tv-preview.html'), page);
  console.log('built', path.join(out, 'satania-tv-preview.html'), (page.length / 1024).toFixed(0) + ' KB');
}

if (has('single')) await buildSingle(); else await buildMulti();
