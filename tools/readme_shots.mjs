// readme_shots.mjs — the README's screenshots, taken from the site in this repo.
//
//   node readme_shots.mjs <repo> [name,name]     writes <repo>/.github/readme/<name>-{light,dark}.png
//
// Like the other .mjs tools it runs from a folder outside the repo that has
// puppeteer-core (docs/MAINTAINING.md → Tools). It serves the repo itself, starts with
// an empty browser (nothing marked read) and asks for reduced motion, so figures stand
// still. The `runner` picture downloads Pyodide and really runs the code.
// .github/ is left out of the GitHub Pages site, so the pictures are not published with it.
import puppeteer from 'puppeteer-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const repo = path.resolve(process.argv[2] || '.');
const only = process.argv[3]?.split(',');
const out = path.join(repo, '.github', 'readme');
const chrome = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome'].find(p => fs.existsSync(p));
const wait = ms => new Promise(r => setTimeout(r, ms));

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const file = path.join(repo, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!file.startsWith(repo + path.sep) || !fs.existsSync(file)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const base = `http://127.0.0.1:${server.address().port}/`;

// Put the element's top edge `gap` px below the top of the window.
const scrollTo = (page, sel, gap) => page.evaluate((s, g) => {
  const el = document.querySelector(s);
  window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - g, behavior: 'instant' });
}, sel, gap);

const SHOTS = {
  home:   { hash: 'home', w: 1000, h: 700 },
  topic:  { hash: 'biasvar', act: p => scrollTo(p, '#sec-biasvar .anim-wrap', 70) },
  map:    { hash: 'xgbflow', act: p => scrollTo(p, '#sec-xgbflow .fl-gate', 120) },
  runner: { hash: 'linalg', act: async p => {
    await p.evaluate(() => document.querySelector('#sec-linalg .code-runner .run-btn').click());
    await p.waitForFunction(() => {
      const t = document.querySelector('#sec-linalg .code-output').textContent;
      return !/Click|Loading|Running|Installing|…\s*$/i.test(t) && t.trim().length > 20;
    }, { timeout: 120000 });
    await scrollTo(p, '#sec-linalg .code-output', 260);
  } },
  search: { hash: 'home', act: async p => {
    await p.keyboard.press('/');
    await wait(2500);                       // the index is built from all 64 pages
    await p.keyboard.type('early stopping', { delay: 30 });
  } },
};

const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
try {
  for (const [name, s] of Object.entries(SHOTS)) {
    if (only && !only.includes(name)) continue;
    for (const theme of ['light', 'dark']) {
      const ctx = await browser.createBrowserContext();
      const page = await ctx.newPage();
      await page.setViewport({ width: s.w || 640, height: s.h || 440, deviceScaleFactor: 2 });
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' },
        { name: 'prefers-color-scheme', value: theme }]);
      await page.evaluateOnNewDocument(t => localStorage.setItem('ml-guide-theme', t), theme);
      await page.goto(base + '#' + s.hash, { waitUntil: 'networkidle2' });
      await wait(1500);
      if (s.act) { await s.act(page); await wait(1200); }
      const file = path.join(out, `${name}-${theme}.png`);
      await page.screenshot({ path: file });
      console.log(`${name}-${theme}.png  ${Math.round(fs.statSync(file).size / 1024)} KB`);
      await ctx.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
