/**
 * Builds every image on this profile, each in a light and a dark version,
 * and writes README.md around them.
 *
 * It's all SVG and CSS, so it animates on GitHub. GitHub shows README images
 * as <img>, which can't fetch fonts or pictures from anywhere else, so each
 * SVG carries its own copy of Geist (only the letters it uses) and its
 * screenshot.
 *
 *   npm install
 *   npm run build
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as fontkit from 'fontkit';
import subsetFont from 'subset-font';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

// ─── Content ────────────────────────────────────────────────────────────────

const me = {
  name: 'Omira Nimsath Kularatne',
  nameLines: ['Omira Nimsath', 'Kularatne'],
  role: 'Computer Science undergraduate',
  status: 'Open to internships from January 2027',
  focus: ['Focused on DevOps and cloud: pipelines, containers', 'and infrastructure as code.'],
  site: 'https://omiranimsath.com',
  siteLabel: 'omiranimsath.com',
  linkedin: 'https://www.linkedin.com/in/omira-nimsath-a829aa226/',
  email: 'omirakularatne@gmail.com',
};

const intro = [
  "I'm a Computer Science undergraduate at SLIIT, focused on DevOps and cloud. I enjoy the work that gets software into production and keeps it running: build pipelines, automated tests, containers and cloud infrastructure, along with the backend services behind them.",
  "I'm looking for a six-month DevOps internship from January 2027.",
];

// Shown in green wherever they appear, so the DevOps side is easy to spot.
const devops = new Set(['Azure', 'Microsoft Azure', 'Terraform', 'Docker', 'GitHub Actions', 'Git']);

const projects = [
  {
    id: 'swiftcare', title: 'SwiftCare', kind: 'CI/CD and cloud', featured: true,
    repo: 'https://github.com/swiftcare-org/swiftcare', demo: 'https://youtu.be/Y_9z7qljTBo',
    text: 'A clinic system that takes patients from check-in to prescription, built as microservices on Microsoft Azure. I set up the CI/CD pipeline and cloud infrastructure, and built the patient queue and its automated tests.',
    tags: ['Azure', 'Terraform', 'Docker', 'GitHub Actions', '.NET', 'Kafka'],
  },
  {
    id: 'urbanfresh', title: 'UrbanFresh', kind: 'Deployment and full-stack',
    repo: 'https://github.com/IT24103439/UrbanFresh', demo: 'https://youtu.be/JhrPOy0W5UM',
    text: 'Grocery ordering and inventory with online payments. I set up its automated deployment to Azure, and built sign-in, ordering, payments and stock tracking.',
    tags: ['Azure', 'GitHub Actions', 'Spring Boot', 'React', 'MySQL'],
  },
  {
    id: 'cloudbox', title: 'CloudBox', kind: 'Distributed systems',
    repo: 'https://github.com/OmiraNimsath/CloudBox',
    text: 'Distributed file storage that keeps working when servers fail. I built the failure detection and the self-healing that restores files when a server comes back.',
    tags: ['Java', 'Spring Boot', 'ZooKeeper', 'React'],
  },
  {
    id: 'readora', title: 'Readora', kind: 'Deployment and full-stack',
    repo: 'https://github.com/IT24103439/Readora',
    text: 'An online bookstore with a role-based admin portal. I deployed it to Azure, and built sign-in and user roles, the admin tools and the sales dashboard.',
    tags: ['Azure', 'Spring Boot', 'React', 'TypeScript', 'MySQL'],
  },
  {
    id: 'factory-reset', title: 'Factory Reset', kind: 'Game AI',
    repo: 'https://github.com/factory-reset-org/factory-reset', demo: 'https://youtu.be/3QQplArA40s',
    text: 'A first-person Unity game where every enemy has its own AI. I built the final boss, which predicts where the player is heading, plus the animation and cutscenes.',
    tags: ['Unity', 'C#', 'Game AI', 'Pathfinding'],
  },
];

const toolkit = [
  { label: 'Cloud & DevOps', items: ['Microsoft Azure', 'Docker', 'GitHub Actions', 'Terraform', 'Git'] },
  { label: 'Languages', items: ['C#', 'Java', 'TypeScript', 'SQL', 'Python'] },
  { label: 'Frameworks & data', items: ['.NET', 'Spring Boot', 'React', 'Node.js', 'MySQL'] },
];

const education = [
  { label: 'Degree', value: 'BSc (Hons)', sub: 'Computer Science, SLIIT' },
  { label: 'CGPA', value: '3.93', sub: 'out of 4.00', bar: 3.93 / 4, accent: true },
  { label: 'Dean’s List', value: '4 of 4', sub: 'semesters so far', steps: 4 },
  { label: 'Available', value: 'Jan 2027', sub: 'for a six-month internship', live: true },
];

// ─── Look: the same tokens as omiranimsath.com (src/styles/global.css) ─────

const themes = {
  dark: {
    name: 'dark',
    bg: '#0d0f12', surface: '#14161a', surfaceHi: '#1a1d22', raised: '#1f2228',
    line: 'rgb(255 255 255 / 0.08)', lineStrong: 'rgb(255 255 255 / 0.14)',
    fg: '#ededef', muted: '#a1a6b0', faint: '#6f7480',
    accent: '#34d399', accentInk: '#04140d', accentSoft: 'rgb(52 211 153 / 0.1)', accentLine: 'rgb(52 211 153 / 0.35)',
    head: '#eafff6', dots: 0.09, dotsLit: 0.9, glow: 0.34, shadow: 0.5, sheen: 0.08,
  },
  light: {
    name: 'light',
    bg: '#fafaf9', surface: '#ffffff', surfaceHi: '#ffffff', raised: '#f1f1ee',
    line: 'rgb(17 17 17 / 0.08)', lineStrong: 'rgb(17 17 17 / 0.14)',
    fg: '#15171c', muted: '#545a66', faint: '#8a909b',
    accent: '#047857', accentInk: '#ffffff', accentSoft: 'rgb(4 120 87 / 0.07)', accentLine: 'rgb(4 120 87 / 0.3)',
    head: '#047857', dots: 0.12, dotsLit: 0.5, glow: 0.13, shadow: 0.1, sheen: 0.35,
  },
};

// ─── Type ───────────────────────────────────────────────────────────────────

const FONT = fs.readFileSync(path.join(here, 'fonts/geist-latin-wght-normal.woff2'));
const geist = fontkit.create(FONT);
const capHeight = geist.capHeight / geist.unitsPerEm;
const faces = new Map();

/** Width of a line of Geist text, matching how browsers lay it out. */
function measure(str, size, weight = 400, ls = 0) {
  if (!faces.has(weight)) faces.set(weight, geist.getVariation({ wght: weight }));
  const face = faces.get(weight);
  return (face.layout(str).advanceWidth * size) / face.unitsPerEm + ls * [...str].length;
}

function wrap(str, size, weight, maxW) {
  const lines = [];
  let line = '';
  for (const word of str.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next, size, weight) > maxW) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

// ─── SVG helpers ────────────────────────────────────────────────────────────

let used = new Set(); // characters drawn by the image being built, for the font subset
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n = (v) => +(+v).toFixed(2);
const delay = (s) => `style="animation-delay:${n(s)}s"`;
/** Baseline that centres capital letters on y. */
const centre = (y, size) => y + (size * capHeight) / 2;

function text(x, y, str, o) {
  for (const ch of str) used.add(ch);
  const a = [`x="${n(x)}"`, `y="${n(y)}"`, `font-size="${o.size}"`, `font-weight="${o.weight ?? 400}"`, `fill="${o.fill}"`];
  if (o.ls) a.push(`letter-spacing="${o.ls}"`);
  if (o.anchor) a.push(`text-anchor="${o.anchor}"`);
  if (o.cls) a.push(`class="${o.cls}"`);
  if (o.delay != null) a.push(delay(o.delay));
  return `<text ${a.join(' ')}>${esc(str)}</text>`;
}

/** A polyline with rounded corners. */
function route(points, r = 12) {
  let d = `M${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const d1 = Math.hypot(x1 - x0, y1 - y0);
    const d2 = Math.hypot(x2 - x1, y2 - y1);
    const rr = Math.min(r, d1 / 2, d2 / 2);
    d += ` L${n(x1 - ((x1 - x0) / d1) * rr)} ${n(y1 - ((y1 - y0) / d1) * rr)}`;
    d += ` Q${x1} ${y1} ${n(x1 + ((x2 - x1) / d2) * rr)} ${n(y1 + ((y2 - y1) / d2) * rr)}`;
  }
  const [xl, yl] = points[points.length - 1];
  return `${d} L${xl} ${yl}`;
}

/** ↗, drawn in an s×s box whose top-left corner is (x, y). */
function arrow(x, y, s, color, width = 2) {
  return `<path d="M${n(x)} ${n(y + s)} L${n(x + s)} ${n(y)} M${n(x + s * 0.32)} ${n(y)} H${n(x + s)} V${n(y + s * 0.68)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/** A pulse of light that runs once along a path, then waits out the rest of its cycle. */
function pulse(t, d, { delay: start, cycle, glow = 7 }) {
  const timing = `style="animation-duration:${cycle}s;animation-delay:${n(start)}s"`;
  const common = `d="${d}" pathLength="100" fill="none" stroke-linecap="round" opacity="0"`;
  return [
    `<path class="pulse" ${timing} ${common} stroke="${t.accent}" stroke-width="${glow}" stroke-dasharray="14 186" filter="url(#soft)"/>`,
    `<path class="pulse" ${timing} ${common} stroke="${t.accent}" stroke-width="2" stroke-dasharray="14 186"/>`,
    `<path class="pulse pulse-head" ${timing} ${common} stroke="${t.head}" stroke-width="2.6" stroke-dasharray="3 197"/>`,
  ].join('\n');
}

const softFilter = `<filter id="soft" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>`;
const dotsPattern = (t, id = 'dots', r = 1.1, color = t.fg) =>
  `<pattern id="${id}" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="11" cy="11" r="${r}" fill="${color}"/></pattern>`;

/** Pills that wrap onto new rows. Returns the markup and how many rows it took. */
function chips(t, items, x, y, maxW, o) {
  const dotW = o.dots ? 15 : 0;
  let cx = x;
  let cy = y;
  let rows = 1;
  let out = '';
  items.forEach((item, i) => {
    const accent = devops.has(item);
    const w = Math.round(measure(item, o.size, o.weight) + o.pad * 2 + (accent ? dotW : 0));
    if (cx > x && cx + w > x + maxW) {
      cx = x;
      cy += o.h + o.gap;
      rows++;
    }
    const tx = cx + o.pad + (accent ? dotW : 0);
    out += `<g class="rise" ${delay(o.delay + i * o.step)}>`;
    out += `<rect x="${cx + 0.5}" y="${cy + 0.5}" width="${w - 1}" height="${o.h - 1}" rx="${(o.h - 1) / 2}" fill="${accent ? t.accentSoft : o.fill}" stroke="${accent ? t.accentLine : t.line}"/>`;
    if (accent && o.dots) out += `<circle class="blip" ${delay(o.blip + o.blipIndex++ * 0.35)} cx="${cx + o.pad + 3.5}" cy="${cy + o.h / 2}" r="3.5" fill="${t.accent}"/>`;
    out += text(tx, centre(cy + o.h / 2, o.size), item, { size: o.size, weight: o.weight, fill: accent ? t.accent : o.color });
    out += '</g>';
    cx += w + o.gap;
  });
  return { svg: out, rows, bottom: cy + o.h };
}

const BASE_CSS = `
.rise { animation: rise .8s cubic-bezier(.2,.7,.2,1) both; }
@keyframes rise { from { opacity: 0; transform: translateY(12px); } }
.fade { animation: fade .9s ease-out both; }
@keyframes fade { from { opacity: 0; } }
.draw { stroke-dasharray: 100; animation: draw 1.2s cubic-bezier(.45,0,.2,1) both; }
@keyframes draw { from { stroke-dashoffset: 100; } }
.pulse { animation: pulse 8s linear infinite both; }
.pulse-head { animation-name: pulse-head; }
@keyframes pulse { 0% { opacity: 1; stroke-dashoffset: 15; animation-timing-function: cubic-bezier(.45,0,.2,1); } 20% { opacity: 1; stroke-dashoffset: -101; } 20.01%, 100% { opacity: 0; stroke-dashoffset: -101; } }
@keyframes pulse-head { 0% { opacity: 1; stroke-dashoffset: 4; animation-timing-function: cubic-bezier(.45,0,.2,1); } 20% { opacity: 1; stroke-dashoffset: -112; } 20.01%, 100% { opacity: 0; stroke-dashoffset: -112; } }
@media (prefers-reduced-motion: reduce) { * { animation: none !important; } }`;

// ─── Hero ───────────────────────────────────────────────────────────────────

function hero() {
  const W = 1200;
  const H = 420;
  // A hub on the dot grid, with lines running into it along the grid.
  const hub = { x: 979, y: 209, s: 66 };
  const L = hub.x - hub.s / 2;
  const R = hub.x + hub.s / 2;
  const T = hub.y - hub.s / 2;
  const B = hub.y + hub.s / 2;
  const routes = [
    [[627, 77], [847, 77], [847, 187], [L, 187]],
    [[1067, -12], [1067, 99], [979, 99], [979, T]],
    [[1212, 275], [1111, 275], [1111, 209], [R, 209]],
    [[891, 432], [891, 319], [979, 319], [979, B]],
    [[605, 341], [803, 341], [803, 231], [L, 231]],
  ];
  const stubs = [
    [[1212, 143], [1133, 143]],
    [[737, 432], [737, 385]],
  ];
  // One pulse every 1.5 s, each taking 1.5 s (20% of its cycle) to reach the hub.
  const cycle = 7.5;
  const first = 1.7;
  const gap = cycle / routes.length;
  const arrive = first + cycle * 0.2;
  const pill = { x: 72, y: 56, h: 36 };
  pill.w = 34 + measure(me.status, 15, 450) + 18;

  return {
    name: 'hero', w: W, h: H,
    alt: `${me.name}. ${me.role}, focused on DevOps and cloud. ${me.status}.`,
    css: `
.hub { transform-box: fill-box; transform-origin: center; animation: pop .8s .9s cubic-bezier(.3,1.4,.5,1) both; }
@keyframes pop { from { opacity: 0; transform: scale(.8); } }
.ring { transform-box: fill-box; transform-origin: center; opacity: 0; animation: ring ${gap}s ${arrive}s ease-out infinite; }
@keyframes ring { 0% { opacity: .9; transform: scale(1); } 85%, 100% { opacity: 0; transform: scale(1.8); } }
.core { animation: fade .6s 1.1s both, flash ${gap}s ${arrive}s ease-out infinite; }
@keyframes flash { 0% { opacity: 1; } 80%, 100% { opacity: .45; } }
.ripple { transform-box: fill-box; transform-origin: center; animation: ripple 2.4s ease-out infinite; }
@keyframes ripple { from { opacity: .55; transform: scale(1); } 70%, to { opacity: 0; transform: scale(3.2); } }
.lit { animation: fade 1.6s 1.1s ease-out both; }
.glow { animation: fade 1.6s 1.1s ease-out both, breathe 5s 3s ease-in-out infinite alternate; }
@keyframes breathe { to { opacity: .6; } }`,
    render(t) {
      const cx = hub.x - 12;
      const cy = hub.y - 12;
      const squares = [[0, 0], [14, 0], [0, 14], [14, 14]]
        .map(([dx, dy]) => `<rect x="${cx + dx}" y="${cy + dy}" width="10" height="10" rx="2.5" fill="${t.accent}"/>`)
        .join('');
      return `<defs>
${dotsPattern(t)}${dotsPattern(t, 'dots-lit', 1.4, t.accent)}
<linearGradient id="fade-right" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#fff"/></linearGradient>
<mask id="m-dots"><rect width="${W}" height="${H}" fill="url(#fade-right)"/></mask>
<radialGradient id="lit-area" cx="${hub.x}" cy="${hub.y}" r="400" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<mask id="m-lit"><rect width="${W}" height="${H}" fill="url(#lit-area)"/></mask>
<linearGradient id="fade-in" x1="560" y1="0" x2="780" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>
<mask id="m-routes"><rect width="${W}" height="${H}" fill="url(#fade-in)"/></mask>
<radialGradient id="glow" cx="${hub.x}" cy="${hub.y}" r="320" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${t.accent}" stop-opacity="${t.glow}"/><stop offset=".6" stop-color="${t.accent}" stop-opacity="${t.glow * 0.25}"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></radialGradient>
<linearGradient id="hub-fill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.surfaceHi}"/><stop offset="1" stop-color="${t.surface}"/></linearGradient>
<filter id="blur" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="lift" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000" flood-opacity="${t.shadow}"/></filter>
${softFilter}
<clipPath id="frame"><rect width="${W}" height="${H}" rx="24"/></clipPath>
</defs>
<g clip-path="url(#frame)">
<rect width="${W}" height="${H}" fill="${t.bg}"/>
<rect width="${W}" height="${H}" fill="url(#dots)" opacity="${t.dots}" mask="url(#m-dots)"/>
<g class="lit"><rect width="${W}" height="${H}" fill="url(#dots-lit)" opacity="${t.dotsLit}" mask="url(#m-lit)"/></g>
<rect class="glow" width="${W}" height="${H}" fill="url(#glow)"/>

<g mask="url(#m-routes)">
${routes.map((p, i) => `<path class="draw" ${delay(0.5 + i * 0.1)} d="${route(p)}" pathLength="100" fill="none" stroke="${t.lineStrong}" stroke-width="1.2"/>`).join('\n')}
${stubs.map((p, i) => `<path class="draw" ${delay(0.8 + i * 0.1)} d="${route(p)}" pathLength="100" fill="none" stroke="${t.lineStrong}" stroke-width="1.2"/><circle class="fade" ${delay(1.6)} cx="${p[1][0]}" cy="${p[1][1]}" r="3.5" fill="${t.bg}" stroke="${t.lineStrong}" stroke-width="1.2"/>`).join('\n')}
${routes.map((p, i) => pulse(t, route(p), { delay: first + i * gap, cycle })).join('\n')}
</g>

<g class="hub">
<rect x="${L}" y="${T}" width="${hub.s}" height="${hub.s}" rx="18" fill="url(#hub-fill)" stroke="${t.lineStrong}" filter="url(#lift)"/>
<g class="core"><g filter="url(#blur)">${squares}</g>${squares}</g>
<rect class="ring" x="${L}" y="${T}" width="${hub.s}" height="${hub.s}" rx="18" fill="none" stroke="${t.accent}" stroke-width="1.5"/>
</g>

<g class="rise" ${delay(0.05)}>
<rect x="${pill.x + 0.5}" y="${pill.y + 0.5}" width="${n(pill.w)}" height="${pill.h - 1}" rx="${(pill.h - 1) / 2}" fill="${t.surface}" stroke="${t.lineStrong}"/>
<circle class="ripple" cx="${pill.x + 20}" cy="${pill.y + pill.h / 2}" r="4" fill="${t.accent}"/>
<circle cx="${pill.x + 20}" cy="${pill.y + pill.h / 2}" r="4" fill="${t.accent}"/>
${text(pill.x + 34, centre(pill.y + pill.h / 2, 15), me.status, { size: 15, weight: 450, fill: t.muted })}
</g>
<g class="rise" ${delay(0.15)}>
${text(70, 170, me.nameLines[0], { size: 64, weight: 620, ls: -1.9, fill: t.fg })}
${text(70, 240, me.nameLines[1], { size: 64, weight: 620, ls: -1.9, fill: t.fg })}
</g>
${text(72, 290, me.role, { size: 26, weight: 520, ls: -0.3, fill: t.accent, cls: 'rise', delay: 0.3 })}
<g class="rise" ${delay(0.4)}>
${text(72, 330, me.focus[0], { size: 19, fill: t.muted })}
${text(72, 358, me.focus[1], { size: 19, fill: t.muted })}
</g>
</g>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="23.5" fill="none" stroke="${t.line}"/>`;
    },
  };
}

// ─── Link buttons ───────────────────────────────────────────────────────────

function button(name, label, primary) {
  const size = 17;
  const weight = 560;
  const h = 52;
  const padL = 24;
  const a = 11;
  const padR = 22;
  const w = Math.ceil(padL + measure(label, size, weight) + 12 + a + padR);
  return {
    name, w, h, alt: label,
    css: primary
      ? `.btn-sheen { animation: btn-sheen 6s 1.2s ease-in-out infinite both; }
@keyframes btn-sheen { 0% { transform: translateX(0); } 25%, 100% { transform: translateX(${w + 160}px); } }`
      : '',
    render(t) {
      const fill = primary ? t.accent : t.surface;
      const color = primary ? t.accentInk : t.fg;
      return `<defs>
<clipPath id="clip"><rect width="${w}" height="${h}" rx="${h / 2}"/></clipPath>
<linearGradient id="sheen" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".4"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
</defs>
<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="${(h - 1) / 2}" fill="${fill}" stroke="${primary ? fill : t.lineStrong}"/>
${primary ? `<g clip-path="url(#clip)"><g transform="skewX(-20)"><rect class="btn-sheen" x="-110" y="0" width="70" height="${h}" fill="url(#sheen)"/></g></g>` : ''}
${text(padL, centre(h / 2, size), label, { size, weight, fill: color })}
${arrow(w - padR - a, h / 2 - a / 2, a, primary ? color : t.muted, 1.8)}`;
    },
  };
}

// ─── Section headings ───────────────────────────────────────────────────────

function heading(name, index, label, offset) {
  const W = 1200;
  const H = 64;
  const mid = 34;
  const lx = 2 + measure(index, 16, 600, 0.5) + 14;
  const x1 = lx + measure(label, 26, 620, -0.4) + 28;
  const x2 = W - 12;
  const d = `M${n(x1)} ${mid} H${x2 - 8}`;
  return {
    name, w: W, h: H, alt: label,
    render(t) {
      return `<defs>${softFilter}</defs>
${text(2, centre(mid, 16), index, { size: 16, weight: 600, ls: 0.5, fill: t.accent, cls: 'rise', delay: 0.05 })}
${text(lx, centre(mid, 26), label, { size: 26, weight: 620, ls: -0.4, fill: t.fg, cls: 'rise', delay: 0.1 })}
<path class="draw" ${delay(0.3)} d="${d}" pathLength="100" fill="none" stroke="${t.lineStrong}" stroke-width="1.2"/>
<circle class="fade" ${delay(1.2)} cx="${x2}" cy="${mid}" r="3.5" fill="${t.accent}"/>
${pulse(t, d, { delay: 1.6 + offset, cycle: 9, glow: 6 })}`;
    },
  };
}

// ─── Project cards ──────────────────────────────────────────────────────────

function projectCard(p, index, shot, side) {
  const featured = !!p.featured;
  const W = featured ? 1200 : 590;
  // Half cards get 8px of empty space on their inner side, so a pair lines up
  // with the wide card above and leaves an even 16px gap between them.
  const gutter = featured ? 0 : 8;
  const offset = side === 'right' ? gutter : 0;
  const H = featured ? 420 : 470;
  const x = featured ? 48 : 32;
  const textW = featured ? 486 : 526;
  const titleSize = featured ? 46 : 36;
  const bodySize = featured ? 19 : 18.5;
  const lh = featured ? 29 : 27;
  const eyebrowY = featured ? 64 : 50;
  const titleY = featured ? 118 : 98;
  const bodyY = featured ? 162 : 136;
  const lines = wrap(p.text, bodySize, 400, textW);
  const maxLines = featured ? 5 : 3;
  if (lines.length > maxLines) throw new Error(`${p.title}: text runs to ${lines.length} lines (max ${maxLines})`);
  const chipsY = featured ? bodyY + (lines.length - 1) * lh + 30 : bodyY + (maxLines - 1) * lh + 26;
  const chipH = featured ? 32 : 30;
  const shotBox = featured ? { x: 576, y: 60, w: 700 } : { x: 32, y: chipsY + chipH + 30, w: 526 };
  shotBox.h = Math.round((shotBox.w * shot.h) / shot.w);
  const titleW = measure(p.title, titleSize, 640, featured ? -1.3 : -1);
  const kind = p.kind.toUpperCase();
  const idx = String(index).padStart(2, '0');
  const idxW = measure(idx, 15, 600, 0.5);
  const sheenAt = 3 + index * 1.3;

  return {
    name: `project-${p.id}`, w: W + gutter, h: H,
    alt: `${p.title}: ${p.text} Built with ${p.tags.join(', ')}.`,
    css: `
.shot { animation: shot 1s .35s cubic-bezier(.2,.7,.2,1) both; }
@keyframes shot { from { opacity: 0; transform: translateY(28px); } }
.sheen { animation: sheen 10s ${sheenAt}s ease-in-out infinite both; }
@keyframes sheen { 0% { transform: translateX(0); } 14%, 100% { transform: translateX(${shotBox.w + 500}px); } }`,
    render(t) {
      const chipRow = chips(t, p.tags, x, chipsY, featured ? textW + 50 : textW, {
        size: featured ? 14.5 : 14, weight: 500, h: chipH, pad: 13, gap: 8, fill: t.raised, color: t.muted,
        delay: 0.35, step: 0.04,
      });
      if (!featured && chipRow.rows > 1) throw new Error(`${p.title}: tags need ${chipRow.rows} rows (max 1)`);
      if (chipRow.bottom > H - 30) throw new Error(`${p.title}: tags run off the card`);
      const glowX = shotBox.x + shotBox.w / 2;
      return `<g transform="translate(${offset} 0)"><defs>
${dotsPattern(t)}${softFilter}
<clipPath id="card"><rect width="${W}" height="${H}" rx="24"/></clipPath>
<clipPath id="shot-clip"><rect x="${shotBox.x}" y="${shotBox.y}" width="${shotBox.w}" height="${shotBox.h}" rx="14"/></clipPath>
<linearGradient id="card-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.surfaceHi}"/><stop offset="1" stop-color="${t.surface}"/></linearGradient>
<linearGradient id="dots-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>
<mask id="m-dots"><rect width="${W}" height="${H}" fill="url(#dots-fade)"/></mask>
<radialGradient id="glow" cx="${glowX}" cy="${H}" r="${featured ? 460 : 320}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${t.accent}" stop-opacity="${t.glow * 0.8}"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></radialGradient>
<linearGradient id="sheen" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="${t.sheen}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="lift" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="16" stdDeviation="20" flood-color="#000" flood-opacity="${t.shadow}"/></filter>
</defs>
<g clip-path="url(#card)">
<rect width="${W}" height="${H}" fill="url(#card-fill)"/>
<rect width="${W}" height="${H}" fill="url(#dots)" opacity="${t.dots}" mask="url(#m-dots)"/>
<rect width="${W}" height="${H}" fill="url(#glow)"/>

<g class="rise" ${delay(0.05)}>
${text(x, eyebrowY, idx, { size: 15, weight: 600, ls: 0.5, fill: t.accent })}
<path d="M${n(x + idxW + 10)} ${n(eyebrowY - 5.3)} h20" stroke="${t.lineStrong}" stroke-width="1.2"/>
${text(x + idxW + 40, eyebrowY, kind, { size: 13, weight: 600, ls: 1.3, fill: t.faint })}
</g>
<g class="rise" ${delay(0.12)}>
${text(x - 1, titleY, p.title, { size: titleSize, weight: 640, ls: featured ? -1.3 : -1, fill: t.fg })}
${arrow(x + titleW + 14, titleY - titleSize * capHeight + 2, featured ? 15 : 13, t.faint, 2)}
</g>
<g class="rise" ${delay(0.22)}>
${lines.map((l, i) => text(x, bodyY + i * lh, l, { size: bodySize, fill: t.muted })).join('\n')}
</g>
${chipRow.svg}

<g class="shot">
<rect x="${shotBox.x}" y="${shotBox.y}" width="${shotBox.w}" height="${shotBox.h}" rx="14" fill="${t.surface}" filter="url(#lift)"/>
<image href="${shot.href}" x="${shotBox.x}" y="${shotBox.y}" width="${shotBox.w}" height="${shotBox.h}" clip-path="url(#shot-clip)" preserveAspectRatio="xMidYMin slice"/>
<g clip-path="url(#shot-clip)"><g transform="rotate(20 ${glowX} ${shotBox.y + shotBox.h / 2})"><rect class="sheen" x="${shotBox.x - 380}" y="${shotBox.y - 300}" width="160" height="${shotBox.h + 600}" fill="url(#sheen)"/></g></g>
<rect x="${shotBox.x + 0.5}" y="${shotBox.y + 0.5}" width="${shotBox.w - 1}" height="${shotBox.h - 1}" rx="13.5" fill="none" stroke="${t.lineStrong}"/>
</g>
${pulse(t, `M28 0.8 H${W - 28}`, { delay: 2.2 + index * 1.1, cycle: 10, glow: 5 })}
</g>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="23.5" fill="none" stroke="${t.lineStrong}"/></g>`;
    },
  };
}

// ─── Toolkit ────────────────────────────────────────────────────────────────

function toolkitPanel() {
  const W = 1200;
  const pad = 40;
  const labelW = 250;
  const rowH = 42;
  const rowGap = 26;
  const top = 34;
  const H = top * 2 + toolkit.length * rowH + (toolkit.length - 1) * rowGap;
  return {
    name: 'toolkit', w: W, h: H,
    alt: toolkit.map((r) => `${r.label}: ${r.items.join(', ')}`).join('. ') + '.',
    css: `
.blip { animation: blip 6s 1.6s ease-in-out infinite both; }
@keyframes blip { 0%, 24%, 100% { opacity: .35; } 6% { opacity: 1; } }`,
    render(t) {
      let blipIndex = 0;
      const rows = toolkit.map((row, i) => {
        const y = top + i * (rowH + rowGap);
        const sep = i < toolkit.length - 1 ? `<path class="draw" ${delay(0.2 + i * 0.1)} d="M${pad} ${y + rowH + rowGap / 2} H${W - pad}" pathLength="100" stroke="${t.line}" stroke-width="1"/>` : '';
        const o = { size: 17, weight: 500, h: rowH, pad: 18, gap: 10, fill: t.raised, color: t.fg, delay: 0.15 + i * 0.12, step: 0.05, dots: true, blip: 1.6, blipIndex };
        const row_ = chips(t, row.items, pad + labelW, y, W - pad * 2 - labelW, o);
        blipIndex = o.blipIndex;
        if (row_.rows > 1) throw new Error(`Toolkit row "${row.label}" wraps`);
        return text(pad, centre(y + rowH / 2, 14), row.label.toUpperCase(), { size: 14, weight: 600, ls: 1.4, fill: t.faint, cls: 'rise', delay: 0.1 + i * 0.12 }) + row_.svg + sep;
      });
      return `<defs><linearGradient id="panel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.surfaceHi}"/><stop offset="1" stop-color="${t.surface}"/></linearGradient></defs>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="23.5" fill="url(#panel)" stroke="${t.lineStrong}"/>
${rows.join('\n')}`;
    },
  };
}

// ─── Education ──────────────────────────────────────────────────────────────

function educationPanel() {
  const W = 1200;
  const H = 214;
  const cw = W / education.length;
  const vizY = 180;
  return {
    name: 'education', w: W, h: H,
    alt: education.map((e) => `${e.label}: ${e.value}, ${e.sub}`).join('. ') + '.',
    css: `
.grow { transform-box: fill-box; transform-origin: left center; animation: grow 1.4s .6s cubic-bezier(.2,.7,.2,1) both; }
@keyframes grow { from { transform: scaleX(0); } }`,
    render(t) {
      const cols = education.map((e, i) => {
        const x0 = i * cw + 36;
        const vw = cw - 72;
        let viz = `<rect x="${x0}" y="${vizY - 2}" width="${vw}" height="4" rx="2" fill="${t.raised}"/>`;
        if (e.bar) viz += `<rect class="grow" x="${x0}" y="${vizY - 2}" width="${n(vw * e.bar)}" height="4" rx="2" fill="${t.accent}"/>`;
        if (e.steps) {
          const sw = (vw - (e.steps - 1) * 6) / e.steps;
          viz = Array.from({ length: e.steps }, (_, k) => `<rect class="fade" ${delay(0.7 + k * 0.2)} x="${n(x0 + k * (sw + 6))}" y="${vizY - 2}" width="${n(sw)}" height="4" rx="2" fill="${t.accent}"/>`).join('');
        }
        if (e.live) viz += pulse(t, `M${x0} ${vizY} H${x0 + vw}`, { delay: 1.4, cycle: 4, glow: 5 });
        const divider = i > 0 ? `<path class="draw" ${delay(0.2)} d="M${i * cw} 32 V${H - 32}" pathLength="100" stroke="${t.line}" stroke-width="1"/>` : '';
        return `${divider}
<g class="rise" ${delay(0.1 + i * 0.1)}>
${text(x0, 58, e.label.toUpperCase(), { size: 14, weight: 600, ls: 1.4, fill: t.faint })}
${text(x0 - 1, 120, e.value, { size: 44, weight: 640, ls: -1.3, fill: e.accent ? t.accent : t.fg })}
${text(x0, 152, e.sub, { size: 16, fill: t.muted })}
</g>
${viz}`;
      });
      return `<defs>${softFilter}<linearGradient id="panel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.surfaceHi}"/><stop offset="1" stop-color="${t.surface}"/></linearGradient></defs>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="23.5" fill="url(#panel)" stroke="${t.lineStrong}"/>
${cols.join('\n')}`;
    },
  };
}

// ─── Output ─────────────────────────────────────────────────────────────────

async function screenshot(id, width) {
  const buf = await sharp(path.join(here, 'images', `${id}.webp`)).resize({ width }).webp({ quality: 76 }).toBuffer();
  const meta = await sharp(buf).metadata();
  return { href: `data:image/webp;base64,${buf.toString('base64')}`, w: meta.width, h: meta.height };
}

async function write(comp) {
  used = new Set();
  const bodies = Object.fromEntries(Object.values(themes).map((t) => [t.name, comp.render(t)]));
  const font = (await subsetFont(FONT, `${[...used].join('')} `, { targetFormat: 'woff2' })).toString('base64');
  let bytes = 0;
  for (const t of Object.values(themes)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${comp.w}" height="${comp.h}" viewBox="0 0 ${comp.w} ${comp.h}" role="img">
<title>${esc(comp.alt)}</title>
<style>
@font-face { font-family: 'Geist'; src: url(data:font/woff2;base64,${font}) format('woff2'); font-weight: 100 900; }
text { font-family: 'Geist', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif; }${BASE_CSS}${comp.css ?? ''}
</style>
${bodies[t.name]}
</svg>
`;
    fs.writeFileSync(path.join(root, 'assets', `${comp.name}-${t.name}.svg`), svg);
    bytes = Math.max(bytes, svg.length);
  }
  console.log(`${comp.name.padEnd(24)} ${String(comp.w).padStart(4)}×${String(comp.h).padEnd(4)} ${(bytes / 1024).toFixed(0).padStart(4)} KB`);
}

function picture(name, alt, width) {
  const src = (theme) => `assets/${name}-${theme}.svg`;
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="${src('dark')}"><source media="(prefers-color-scheme: light)" srcset="${src('light')}"><img src="${src('light')}" alt="${esc(alt)}"${width ? ` width="${width}"` : ''}></picture>`;
}

function readme(c) {
  const a = (href, inner) => `<a href="${href}">${inner}</a>`;
  const card = (p, width) => a(p.repo, picture(c[`project-${p.id}`].name, c[`project-${p.id}`].alt, width));
  const [featured, ...rest] = projects;
  const pairs = [];
  for (let i = 0; i < rest.length; i += 2) pairs.push(rest.slice(i, i + 2));
  const demos = projects.filter((p) => p.demo).map((p) => a(p.demo, p.title)).join(' · ');
  const img = (name, width = '100%') => picture(name, c[name].alt, width);
  return `<!-- Generated by src/build.mjs: change the content there, then run npm run build. -->

${a(me.site, img('hero'))}

<p>
${a(me.site, img('link-site', null))}
${a(me.linkedin, img('link-linkedin', null))}
${a(`mailto:${me.email}`, img('link-email', null))}
</p>

${intro.join('\n\n')}

<p>${img('heading-work')}</p>

<p>${card(featured, '100%')}</p>

${pairs.map((pair) => `<p>${pair.map((p) => card(p, '49.9%')).join('')}</p>`).join('\n\n')}

<p><sub>Demo videos: ${demos}</sub></p>

<p>${img('heading-toolkit')}</p>

<p>${img('toolkit')}</p>

<p>${img('heading-education')}</p>

<p>${img('education')}</p>

<p><sub>Every image here is SVG and CSS generated by ${a('src/build.mjs', 'src/build.mjs')}, with light and dark versions that follow your GitHub theme.</sub></p>
`;
}

const shots = {};
for (const p of projects) shots[p.id] = await screenshot(p.id, p.featured ? 1050 : 790);

const comps = [
  hero(),
  button('link-site', me.siteLabel, true),
  button('link-linkedin', 'LinkedIn', false),
  button('link-email', 'Email', false),
  heading('heading-work', '01', 'Selected work', 0),
  // After the wide card, cards alternate left, right, left, right.
  ...projects.map((p, i) => projectCard(p, i + 1, shots[p.id], p.featured ? null : ['left', 'right'][(i - 1) % 2])),
  heading('heading-toolkit', '02', 'Toolkit', 1.2),
  toolkitPanel(),
  heading('heading-education', '03', 'Education', 2.4),
  educationPanel(),
];

const assets = path.join(root, 'assets');
fs.mkdirSync(assets, { recursive: true });
for (const f of fs.readdirSync(assets)) if (f.endsWith('.svg')) fs.rmSync(path.join(assets, f));
for (const comp of comps) await write(comp);
fs.writeFileSync(path.join(root, 'README.md'), readme(Object.fromEntries(comps.map((c) => [c.name, c]))));
console.log('README.md');
