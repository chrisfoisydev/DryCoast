// node build.mjs            -> dist/     one HTML file per page (deploy this)
// node build.mjs --preview  -> preview/  every page in one HTML file, routed by #hash
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { pages, shell, esc } from './src/pages.mjs';
import { settings, badSoldOut, badDrop, dropState } from './src/data.mjs';

const bad = badSoldOut();
if (bad.length) { console.error(`soldOut in src/data.mjs has entries that match nothing: ${bad.join(', ')}`); process.exit(1); }
if (badDrop()) { console.error(`drop in src/data.mjs has ${badDrop()}`); process.exit(1); }

const preview = process.argv.includes('--preview');
const out = new URL(preview ? './preview/' : './dist/', import.meta.url);
mkdirSync(out, { recursive: true });
for (const d of ['img', 'fonts']) cpSync(new URL(`./src/${d}/`, import.meta.url), new URL(`${d}/`, out), { recursive: true });
rmSync(new URL('film/', out), { recursive: true, force: true });
if (existsSync(new URL('./src/film/', import.meta.url))) cpSync(new URL('./src/film/', import.meta.url), new URL('film/', out), { recursive: true });
for (const f of ['style.css', 'app.js']) cpSync(new URL(`./src/${f}`, import.meta.url), new URL(f, out));

const url = preview ? k => '#' + k : k => (k === 'home' ? 'index' : k) + '.html';
const P = pages(url);
const colors = { blue: '#12309A', yellow: '#FDD00A', red: '#D43714', black: '#1C1A18', 's-black': '#262422', 's-red': '#A93A22', 's-natural': '#E9DCC6', 's-blue': '#2D4588', 's-gold': '#DDAE45' };
const doc = (key, p, extra) => `<!DOCTYPE html>
<html lang="en" data-drop="${dropState()}"><head><meta charset="utf-8"><title>${esc(p.title)}</title>
${preview ? '<meta name="claude:search" content="Online store for Dry Coast pizza products: flour, olive oils, sauce, salt and T-shirts. Browse, filter, read recipes and fill a slide-in cart. Bold flat poster look in blue, yellow, red and cream, with giant words rippling on a horizon.">' : ''}
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${esc(p.desc)}"><meta name="theme-color" content="${colors[p.theme]}">
<meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.desc)}">${settings.siteUrl ? `<meta property="og:image" content="${settings.siteUrl}/img/share.png">` : ''}
${p.private ? '<meta name="robots" content="noindex">' : ''}<link rel="icon" href="img/icon.png">
<link rel="preload" href="fonts/barlow-latin-900-italic.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="fonts/barlow-condensed-latin-800-italic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="style.css"><script src="app.js" defer></script></head>
<body>${shell(url, key, p, extra)}</body></html>
`;
if (preview) {
  const t = Object.entries(P).map(([k, p]) => `<template data-page="${k}" data-title="${esc(p.title)}" data-theme="${p.theme}">${p.html}</template>`).join('\n');
  writeFileSync(new URL('index.html', out), doc('home', { ...P.home, title: 'Dry Coast store' }, t));
} else for (const [k, p] of Object.entries(P)) writeFileSync(new URL(url(k), out), doc(k, p));
console.log(`${Object.keys(P).length} pages -> ${preview ? 'preview' : 'dist'}/`);
