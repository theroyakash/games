// Builds dist/, the page the desktop app shows, from the web app in ../scoundrel-v2.
// The web page loads two families from Google Fonts. This script downloads them into dist/fonts/google/
// and points the page there, so the app looks the same offline and sends no requests to Google.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';

const web = new URL('../../scoundrel-v2/', import.meta.url);
const dist = new URL('../dist/', import.meta.url);
// Google Fonts picks the file format from the user agent. Safari gets woff2, which every desktop webview reads.
const agent = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
const sheetLink = /<link rel="stylesheet" href="(https:\/\/fonts\.googleapis\.com\/[^"]+)">\n?/g;
const fontUrl = /url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)(?:\s*format\('([^']+)'\))?/g;
const ext = { woff2: 'woff2', woff: 'woff', truetype: 'ttf', opentype: 'otf' };

await rm(dist, { recursive: true, force: true });
// everything except notes and dotfiles such as .DS_Store
await cp(web, dist, { recursive: true, filter: src => !/^\.|\.md$/.test(basename(src)) });

const page = new URL('index.html', dist);
let html = await readFile(page, 'utf8');

async function get(url) {
  const res = await fetch(url, { headers: { 'User-Agent': agent } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res;
}

try {
  const sheets = [...html.matchAll(sheetLink)].map(m => m[1].replaceAll('&amp;', '&'));
  if (sheets.length) {
    await mkdir(new URL('fonts/google/', dist), { recursive: true });
    const saved = new Map(); // font file URL -> path relative to dist/fonts/
    let css = '';
    for (const sheet of sheets) {
      const text = await (await get(sheet)).text();
      for (const [, url, format = 'woff2'] of text.matchAll(fontUrl)) {
        if (saved.has(url)) continue;
        const name = `google/${saved.size}.${ext[format] || 'woff2'}`;
        await writeFile(new URL(name, new URL('fonts/', dist)), Buffer.from(await (await get(url)).arrayBuffer()));
        saved.set(url, name);
      }
      css += text.replace(fontUrl, (m, url) => m.replace(url, saved.get(url)));
    }
    await writeFile(new URL('fonts/google.css', dist), css);

    let first = true;
    html = html
      .replace(/<link rel="preconnect" href="https:\/\/fonts\.(?:googleapis|gstatic)\.com"[^>]*>\n?/g, '')
      .replace(sheetLink, () => first ? (first = false, '<link rel="stylesheet" href="fonts/google.css">\n') : '');
    if (/fonts\.(googleapis|gstatic)\.com/.test(html)) throw new Error('index.html links Google Fonts in a way this script does not recognize');
    await writeFile(page, html);
    console.log(`dist/: saved ${saved.size} Google Fonts files for offline use.`);
  }
} catch (err) {
  // Releases must ship the fonts. A local build without network keeps the web links and still runs.
  if (process.env.CI) throw err;
  console.warn(`dist/: kept Google Fonts as web links (${err.message}).`);
}
