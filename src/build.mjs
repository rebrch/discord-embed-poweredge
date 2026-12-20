// Builds dist/: index.html (with Discord/OpenGraph embed tags), card.png (dark render), discord.md.
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import * as C from './content.mjs';

const require = createRequire(import.meta.url);
const root = new URL('../', import.meta.url);
const dist = new URL('dist/', root);
// Absolute base for og:image. Production (branch main) and local builds use PROD_URL. Pages preview builds (branch dev)
// use their own deployment URL, so a dev link previews the dev image. Dashboard env vars are ignored because wrangler.toml exists.
const PROD_URL = 'https://poweredge.embed.homelab.place';
const preview = process.env.CF_PAGES_BRANCH && process.env.CF_PAGES_BRANCH !== 'main' ? process.env.CF_PAGES_URL : '';
const SITE_URL = (process.env.SITE_URL || preview || PROD_URL).replace(/\/$/, '');

// Discord dark theme palette
const P = {
  bg: '#313338', panel: '#2B2D31', line: '#1E1F22',
  text: '#F2F3F5', muted: '#B5BAC1', faint: '#949BA4',
  blurple: '#5865F2', link: '#A5ACFF',
  green: '#57F287', yellow: '#FEE75C', orange: '#F0B232', red: '#FF6B6E', amd: '#FF8A65',
};
const TIER = { good: P.green, ok: P.green, pricey: P.yellow, expensive: P.orange, new: P.red };

// **bold** -> [{t, b}]
const segs = (s) => s.split(/(\*\*[^*]+\*\*)/).filter(Boolean)
  .map((t) => (t.startsWith('**') ? { t: t.slice(2, -2), b: true } : { t, b: false }));
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const LINK = /\[([^\]]+)\]\(<?([^)>]+)>?\)/g;
const linkText = (s) => s.replace(LINK, '$1');            // image: no URLs
const linkPlain = (s) => s.replace(LINK, '$1: $2');       // OG tags: Discord shows embed descriptions as plain text
const md2html = (s) => segs(s).map((x) => (x.b ? `<b>${esc(x.t)}</b>` : esc(x.t))).join('')
  .replace(/\[([^\]]+)\]\(&lt;([^)]+?)&gt;\)/g, '<a href="$2">$1</a>');
const tagline = C.meta.contribute;
const ogDesc = C.meta.description.map(linkPlain).join('\n');

// ---------- image (satori) ----------
const glyph = (c) => (typeof c === 'string' ? c.replace(/≈/g, '~') : c);
const h = (type, style, ...children) => ({ type, props: { style, children: children.flat().filter((c) => c !== null && c !== false).map(glyph) } });
const rich = (s, style = {}, boldColor = P.text) =>
  h('div', { display: 'flex', flexWrap: 'wrap', ...style },
    segs(s).flatMap((x) => x.t.split(/(?<= )/).map((w) =>
      h('span', x.b ? { fontWeight: 800, color: boldColor, whiteSpace: 'pre' } : { whiteSpace: 'pre' }, w))));
const pill = (text, color) => h('div', {
  display: 'flex', fontSize: 20, fontWeight: 700, color, border: `2px solid ${color}`,
  borderRadius: 999, padding: '2px 14px',
}, text);
const sectionTitle = (t) => h('div', { display: 'flex', fontSize: 22, fontWeight: 800, letterSpacing: 2, color: P.faint, marginBottom: 14 }, t.toUpperCase());
const panel = (style, ...kids) => h('div', { display: 'flex', flexDirection: 'column', background: P.panel, borderRadius: 14, padding: 24, ...style }, ...kids);

function card() {
  const gens = C.generations.map((g) => h('div', {
    display: 'flex', alignItems: 'center', gap: 20, padding: '14px 0', borderBottom: `2px solid ${P.line}`,
  },
  h('div', { display: 'flex', width: 92, fontSize: 34, fontWeight: 800, color: TIER[g.tier] }, g.gen),
  h('div', { display: 'flex', flexDirection: 'column', flex: 1, gap: 4 },
    h('div', { display: 'flex', fontSize: 24, fontWeight: 700, color: P.text }, g.intel),
    g.amd && h('div', { display: 'flex', fontSize: 21, color: P.amd }, `AMD ${g.amd}`),
    g.note && h('div', { display: 'flex', fontSize: 19, color: P.muted }, g.note)),
  pill(g.price, TIER[g.tier])));

  const modelRows = C.models.map((m) => h('div', {
    display: 'flex', alignItems: 'baseline', gap: 16, padding: '9px 0', borderBottom: `2px solid ${P.line}`, fontSize: 21,
  },
  h('div', { display: 'flex', width: 92, fontFamily: 'Mono', fontWeight: 700, fontSize: 22, color: P.link }, m.code),
  h('div', { display: 'flex', width: 74, fontWeight: 700, color: P.text }, m.size),
  h('div', { display: 'flex', width: 62, fontWeight: 700, color: P.yellow }, m.sockets),
  rich(m.note, { flex: 1, color: P.muted }, P.green)));

  const variantRows = C.variants.map((v) => h('div', { display: 'flex', alignItems: 'baseline', gap: 16, fontSize: 21, padding: '5px 0' },
    h('div', { display: 'flex', width: 120, fontFamily: 'Mono', fontWeight: 700, color: P.link }, v.code),
    h('div', { display: 'flex', flex: 1, color: P.muted }, v.note)));

  return h('div', {
    display: 'flex', flexDirection: 'column', width: 1600, background: P.bg, color: P.text,
    fontFamily: 'Inter', padding: 44, gap: 28, boxSizing: 'border-box',
  },
  // header
  h('div', { display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', borderLeft: `8px solid ${P.blurple}`, paddingLeft: 22 },
    h('div', { display: 'flex', flexDirection: 'column', gap: 6 },
      h('div', { display: 'flex', fontSize: 54, fontWeight: 800 }, C.meta.title),
      h('div', { display: 'flex', fontSize: 22, color: P.faint }, linkText(tagline))),
    h('div', { display: 'flex', fontSize: 20, color: P.faint }, SITE_URL.replace(/^https?:\/\//, ''))),
  h('div', { display: 'flex', gap: 28 },
    // left: generations + AMD warning + RAM
    h('div', { display: 'flex', flexDirection: 'column', width: 740, gap: 24 },
      panel({}, sectionTitle('Generations: what to look for'), ...gens,
        rich(C.preGen, { fontSize: 21, color: P.faint, marginTop: 16 }, P.red)),
      panel({ border: `3px solid ${P.red}`, gap: 10 },
        rich(C.amd.rule, { fontSize: 22, color: P.text }, P.amd),
        h('div', { display: 'flex', fontSize: 28, fontWeight: 800, color: P.red }, C.amd.warn.toUpperCase())),
      panel({}, sectionTitle('RAM compatibility'),
        ...C.ram.map((r) => h('div', { display: 'flex', alignItems: 'baseline', gap: 20, padding: '6px 0' },
          h('div', { display: 'flex', width: 92, fontFamily: 'Mono', fontWeight: 700, fontSize: 28, color: P.link }, r.type),
          h('div', { display: 'flex', fontSize: 24, fontWeight: 700, color: P.text }, r.gens))))),
    // right: naming + models + variants
    h('div', { display: 'flex', flexDirection: 'column', flex: 1, gap: 24 },
      panel({},
        sectionTitle('Models: what they do'),
        ...C.naming.map((n) => rich(n, { fontSize: 21, color: P.muted, marginBottom: 4 }, P.text)),
        h('div', { display: 'flex', height: 10 }),
        ...modelRows),
      panel({}, sectionTitle('Variants'), ...variantRows))));
}

async function font(pkg, file) {
  return readFile(require.resolve(`@fontsource/${pkg}/files/${file}`));
}

async function renderPng() {
  const fonts = [
    { name: 'Inter', data: await font('inter', 'inter-latin-400-normal.woff'), weight: 400 },
    { name: 'Inter', data: await font('inter', 'inter-latin-700-normal.woff'), weight: 700 },
    { name: 'Inter', data: await font('inter', 'inter-latin-800-normal.woff'), weight: 800 },
    { name: 'Mono', data: await font('jetbrains-mono', 'jetbrains-mono-latin-700-normal.woff'), weight: 700 },
  ];
  const svg = await satori(card(), {
    width: 1600, fonts,
  });
  return new Resvg(svg, { background: P.bg, fitTo: { mode: 'original' } }).render().asPng();
}

// ---------- discord.md (paste-able message, must stay < 2000 chars) ----------
function discordMd() {
  const L = [];
  L.push(`# __${C.meta.title}__`, `-# ${tagline}`, `## Generations: what to look for`, `-# ${C.preGen}`);
  for (const g of C.generations) {
    L.push(`- **${g.gen} Gen**: ${g.intel}${g.amd ? ` (AMD ${g.amd})` : ''}. *${g.price}.* ${g.note}`.trimEnd());
  }
  L.push(`## RAM compatibility`, ...C.ram.map((r) => `- **${r.gens}**: ${r.type}`));
  L.push(`## Models: what they do`, ...C.naming.map((n) => `-# ${n}`), '```');
  for (const m of C.models) L.push(`${m.code} | ${m.size.padEnd(5)} ${m.sockets.padEnd(4)} | ${m.note.replace(/\*\*/g, '')}`);
  for (const v of C.variants) L.push(`${v.code.padEnd(8)} | ${v.note}`);
  L.push('```', C.amd.rule, `***${C.amd.warn}***`, `-# ${SITE_URL}`);
  return L.join('\n') + '\n';
}

// ---------- index.html ----------
function page(imgVersion) {
  const img = `${SITE_URL}/card.png?v=${imgVersion}`;
  const gens = C.generations.map((g) => `
      <li class="gen" style="--tier:${TIER[g.tier]}">
        <span class="gen-n">${g.gen}</span>
        <div><b>${esc(g.intel)}</b>${g.amd ? `<span class="amd">AMD ${esc(g.amd)}</span>` : ''}${g.note ? `<small>${esc(g.note)}</small>` : ''}</div>
        <span class="pill">${esc(g.price)}</span>
      </li>`).join('');
  const models = C.models.map((m) => `
        <tr><td class="code">${m.code}</td><td>${m.size}</td><td class="sock">${m.sockets}</td><td>${md2html(m.note)}</td></tr>`).join('');
  const variants = C.variants.map((v) => `
        <tr><td class="code">${esc(v.code)}</td><td>${esc(v.note)}</td></tr>`).join('');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(C.meta.title)}</title>
<meta name="description" content="${esc(ogDesc).replace(/\n/g, '&#10;')}">
<meta name="theme-color" content="${P.blurple}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="PowerEdge Decoder">
<meta property="og:url" content="${SITE_URL}/">
<meta property="og:title" content="${esc(C.meta.title)}">
<meta property="og:description" content="${esc(ogDesc).replace(/\n/g, '&#10;')}">
<meta property="og:image" content="${img}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:alt" content="${esc(C.meta.title)}: generations, RAM, model numbers and variants">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${img}">
<link rel="alternate" type="text/markdown" href="discord.md" title="Discord message version">
<style>
  :root{--bg:${P.bg};--panel:${P.panel};--line:${P.line};--text:${P.text};--muted:${P.muted};--faint:${P.faint};
    --blurple:${P.blurple};--link:${P.link};--yellow:${P.yellow};--red:${P.red};--amd:${P.amd};--green:${P.green}}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--text);font:16px/1.45 "gg sans","Noto Sans",Inter,system-ui,sans-serif}
  main{max-width:1240px;margin:0 auto;padding:32px 20px 48px}
  header{border-left:6px solid var(--blurple);padding-left:18px;margin-bottom:24px}
  h1{margin:0;font-size:clamp(28px,4vw,42px);font-weight:800}
  header p{margin:4px 0 0;color:var(--faint)}
  .grid{display:grid;grid-template-columns:1fr 1.15fr;gap:20px;align-items:start}
  @media (max-width:900px){.grid{grid-template-columns:1fr}}
  section{background:var(--panel);border-radius:12px;padding:20px;margin-bottom:20px}
  h2{margin:0 0 10px;font-size:14px;letter-spacing:.12em;text-transform:uppercase;color:var(--faint)}
  ul{list-style:none;margin:0;padding:0}
  .gen{display:grid;grid-template-columns:64px 1fr auto;gap:14px;align-items:center;padding:12px 0;border-bottom:2px solid var(--line)}
  .gen-n{font-size:24px;font-weight:800;color:var(--tier)}
  .gen b{display:block}.gen .amd{display:block;color:var(--amd)}.gen small{display:block;color:var(--muted);font-size:14px}
  .pill{border:2px solid var(--tier);color:var(--tier);border-radius:999px;padding:1px 10px;font-weight:700;font-size:13px;white-space:nowrap}
  .pre{color:var(--faint);margin:14px 0 0}.pre b{color:var(--red)}
  .warn{border:2px solid var(--red)}.warn p{margin:0 0 6px}.warn b{color:var(--amd)}
  .warn strong{display:block;color:var(--red);font-size:20px;font-weight:800;text-transform:uppercase}
  .naming p{margin:0 0 4px;color:var(--muted)}.naming b{color:var(--text)}
  table{width:100%;border-collapse:collapse;margin-top:10px}
  td{padding:8px 10px 8px 0;border-bottom:2px solid var(--line);color:var(--muted);vertical-align:baseline}
  .naming td b{color:var(--green)}
  td.code{font:700 17px ui-monospace,"JetBrains Mono",Consolas,monospace;color:var(--link);white-space:nowrap}
  td:nth-child(2){color:var(--text);font-weight:700;white-space:nowrap}
  td.sock{color:var(--yellow);font-weight:700}
  .variants td:nth-child(2){color:var(--muted);font-weight:400;white-space:normal}
  .ram td.code{font-size:20px}
  a{color:var(--link)}
</style>
</head>
<body>
<main>
  <header>
    <h1>${esc(C.meta.title)}</h1>
    <p>${md2html(tagline)}</p>
    <p>View this page <a href="card.png">as an image</a></p>
  </header>
  <div class="grid">
    <div>
      <section>
        <h2>Generations: what to look for</h2>
        <ul>${gens}
        </ul>
        <p class="pre">${md2html(C.preGen)}</p>
      </section>
      <section class="warn">
        <p>${md2html(C.amd.rule)}</p>
        <strong>⚠ ${esc(C.amd.warn)}</strong>
      </section>
      <section>
        <h2>RAM compatibility</h2>
        <table class="variants ram">${C.ram.map((r) => `
        <tr><td class="code">${esc(r.type)}</td><td>${esc(r.gens)}</td></tr>`).join('')}
        </table>
      </section>
    </div>
    <div>
      <section class="naming">
        <h2>Models: what they do</h2>
        ${C.naming.map((n) => `<p>${md2html(n)}</p>`).join('\n        ')}
        <table>${models}
        </table>
      </section>
      <section>
        <h2>Variants</h2>
        <table class="variants">${variants}
        </table>
      </section>
    </div>
  </div>
</main>
</body>
</html>
`;
}

await mkdir(dist, { recursive: true });
const png = await renderPng();
const ver = createHash('sha256').update(png).digest('hex').slice(0, 10);
const md = discordMd();
await Promise.all([
  writeFile(new URL('card.png', dist), png),
  writeFile(new URL('index.html', dist), page(ver)),
  writeFile(new URL('discord.md', dist), md),
  copyFile(new URL('public/_headers', root), new URL('_headers', dist)),
]);
console.log(`dist/ built: card.png v=${ver} (${png.length} B), discord.md ${md.length} chars${md.length > 2000 ? ' (OVER Discord 2000 limit!)' : ''}, SITE_URL=${SITE_URL}`);
