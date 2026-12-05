/**
 * Builds the profile banner in two themes:
 *   assets/banner-dark.svg and assets/banner-light.svg
 *
 * The README shows the one that matches the visitor's GitHub theme.
 * Geist is embedded as a data URI, because GitHub serves README images
 * as plain <img> files, which can't load web fonts from anywhere else.
 *
 * Run: node banner/build.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const font = fs.readFileSync(path.join(here, 'fonts/geist-latin-wght-normal.woff2')).toString('base64');

// Same tokens as omiranimsath.com (src/styles/global.css).
const themes = {
  dark: {
    bg: '#0d0f12', surface: '#14161a', surfaceHi: '#1a1d22', raised: '#1f2228',
    line: 'rgb(255 255 255 / 0.08)', lineStrong: 'rgb(255 255 255 / 0.14)',
    fg: '#ededef', muted: '#a1a6b0', faint: '#6f7480',
    accent: '#34d399', knob: '#f4f4f5',
    dots: 0.09, dotsLit: 0.9, glow: 0.38, onGlow: 0.85, sheen: '#ffffff', sheenAlpha: 0.07, edge: 0.55,
  },
  light: {
    bg: '#fafaf9', surface: '#ffffff', surfaceHi: '#ffffff', raised: '#e9e9e6',
    line: 'rgb(17 17 17 / 0.08)', lineStrong: 'rgb(17 17 17 / 0.12)',
    fg: '#15171c', muted: '#545a66', faint: '#a3a8b1',
    accent: '#047857', knob: '#ffffff',
    dots: 0.12, dotsLit: 0.5, glow: 0.14, onGlow: 0.16, sheen: '#047857', sheenAlpha: 0.05, edge: 0.45,
  },
};

const W = 1200;
const H = 420;

// The "ON" card on the right.
const card = { x: 828, y: 60, s: 300, r: 30 };
const cx = card.x + card.s / 2;
const cy = card.y + card.s / 2;

// Rounded square as a path that starts at the top middle and runs clockwise,
// so the light can travel round the edge with stroke-dashoffset.
const { x, y, s, r } = card;
const cardPath = [
  `M${cx} ${y}`,
  `H${x + s - r}`, `A${r} ${r} 0 0 1 ${x + s} ${y + r}`,
  `V${y + s - r}`, `A${r} ${r} 0 0 1 ${x + s - r} ${y + s}`,
  `H${x + r}`, `A${r} ${r} 0 0 1 ${x} ${y + s - r}`,
  `V${y + r}`, `A${r} ${r} 0 0 1 ${x + r} ${y}`,
  'Z',
].join(' ');

const pill = { x: 72, y: 56, h: 36 };
const PILL_TEXT = 'Open to internships from January 2027';
const PILL_TEXT_W = 273; // measured width of PILL_TEXT in Geist 15px
pill.w = 34 + PILL_TEXT_W + 18;

const toggle = { w: 54, h: 30 };
toggle.x = cx - toggle.w / 2;
toggle.y = 280;
const knobR = 11;
const knobX = toggle.x + toggle.h / 2;
const knobTravel = toggle.w - toggle.h;

const onBaseline = 240;

function svg(t) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title">
<title id="title">Omira Nimsath Kularatne. Computer Science undergraduate, focused on DevOps and cloud. Open to internships from January 2027.</title>
<defs>
<style>
@font-face { font-family: 'Geist'; src: url(data:font/woff2;base64,${font}) format('woff2'); font-weight: 100 900; font-style: normal; }
text { font-family: 'Geist', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif; }
.pill-text { font-size: 15px; font-weight: 450; fill: ${t.muted}; }
.name { font-size: 64px; font-weight: 620; letter-spacing: -1.9px; fill: ${t.fg}; }
.role { font-size: 26px; font-weight: 520; letter-spacing: -0.3px; fill: ${t.accent}; }
.desc { font-size: 19px; font-weight: 400; fill: ${t.muted}; }
.on { font-size: 140px; font-weight: 640; letter-spacing: -4px; }

/* Final state is the default, so it still looks right with motion turned off. */
.rise { animation: rise .8s cubic-bezier(.2,.7,.2,1) both; }
.d1 { animation-delay: .05s; } .d2 { animation-delay: .15s; } .d3 { animation-delay: .3s; } .d4 { animation-delay: .4s; }
@keyframes rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }

.card { transform-box: fill-box; transform-origin: center; animation: cardIn .9s .15s cubic-bezier(.2,.7,.2,1) both; }
@keyframes cardIn { from { opacity: 0; transform: scale(.96); } to { opacity: 1; transform: none; } }

.ripple { transform-box: fill-box; transform-origin: center; animation: ripple 2.4s ease-out infinite; }
@keyframes ripple { from { opacity: .55; transform: scale(1); } 70%, to { opacity: 0; transform: scale(3.2); } }

.knob { transform: translateX(${knobTravel}px); animation: knob .45s 1s cubic-bezier(.3,1.5,.5,1) both; }
@keyframes knob { from { transform: none; } }
.track-on { animation: fadeIn .3s 1.05s ease-out both; }
@keyframes fadeIn { from { opacity: 0; } }

.on-off { opacity: 0; animation: fadeOut .4s 1.75s ease-out both; }
@keyframes fadeOut { from { opacity: 1; } to { opacity: 0; } }
.on-lit { animation: flicker 1s 1.15s linear both; }
.on-glow { opacity: ${t.onGlow}; animation: flicker 1s 1.15s linear both, breathe 5s 3s ease-in-out infinite alternate; }
@keyframes flicker { 0% { opacity: 0; } 8% { opacity: 1; } 13% { opacity: .12; } 21% { opacity: .9; } 27% { opacity: .25; } 42%, 100% { opacity: 1; } }

/* A comet of light runs once round the card's edge: a blurred glow, a body and a bright head. */
.trace { opacity: 0; animation: 1.9s 1.25s cubic-bezier(.45,0,.25,1) both; }
.trace-body { animation-name: traceBody; }
.trace-head { animation-name: traceHead; }
@keyframes traceBody { 0% { opacity: 0; stroke-dashoffset: 0; } 4%, 85% { opacity: 1; } 100% { opacity: 0; stroke-dashoffset: -100; } }
@keyframes traceHead { 0% { opacity: 0; stroke-dashoffset: -14; } 4%, 85% { opacity: 1; } 100% { opacity: 0; stroke-dashoffset: -114; } }
.edge { opacity: ${t.edge}; animation: edgeIn .9s 2.6s ease-out both; }
@keyframes edgeIn { from { opacity: 0; } }

.lit { animation: lightUp 1.6s 1.3s ease-out both; }
@keyframes lightUp { from { opacity: 0; } }
.glow { animation: lightUp 1.6s 1.3s ease-out both, breathe 5s 3s ease-in-out infinite alternate; }
@keyframes breathe { from { opacity: 1; } to { opacity: .55; } }

.sheen { transform: translateX(0); animation: sheen 9s 3.6s ease-in-out infinite; }
@keyframes sheen { 0% { transform: translateX(0); } 16%, 100% { transform: translateX(640px); } }

@media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
</style>
<pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="11" cy="11" r="1.1" fill="${t.fg}"/></pattern>
<pattern id="dots-lit" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="11" cy="11" r="1.4" fill="${t.accent}"/></pattern>
<linearGradient id="fade-right" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#fff" stop-opacity="1"/>
</linearGradient>
<mask id="m-dots"><rect width="${W}" height="${H}" fill="url(#fade-right)"/></mask>
<radialGradient id="lit-area" cx="${cx}" cy="${cy}" r="420" gradientUnits="userSpaceOnUse">
  <stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".55" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
</radialGradient>
<mask id="m-lit"><rect width="${W}" height="${H}" fill="url(#lit-area)"/></mask>
<radialGradient id="glow" cx="${cx}" cy="${cy}" r="330" gradientUnits="userSpaceOnUse">
  <stop offset="0" stop-color="${t.accent}" stop-opacity="${t.glow}"/><stop offset=".6" stop-color="${t.accent}" stop-opacity="${t.glow * 0.25}"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/>
</radialGradient>
<linearGradient id="card-fill" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="${t.surfaceHi}"/><stop offset="1" stop-color="${t.surface}"/>
</linearGradient>
<linearGradient id="sheen" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="${t.sheen}" stop-opacity="0"/><stop offset=".5" stop-color="${t.sheen}" stop-opacity="${t.sheenAlpha}"/><stop offset="1" stop-color="${t.sheen}" stop-opacity="0"/>
</linearGradient>
<filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter>
<filter id="knob-shadow" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="1" stdDeviation="1.5" flood-color="#000" flood-opacity=".3"/></filter>
<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="lift" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="14" stdDeviation="18" flood-color="#000" flood-opacity="${t === themes.dark ? 0.45 : 0.08}"/></filter>
<clipPath id="frame"><rect width="${W}" height="${H}" rx="24"/></clipPath>
<clipPath id="card-clip"><path d="${cardPath}"/></clipPath>
</defs>

<g clip-path="url(#frame)">
  <rect width="${W}" height="${H}" fill="${t.bg}"/>
  <rect width="${W}" height="${H}" fill="url(#dots)" opacity="${t.dots}" mask="url(#m-dots)"/>
  <g class="lit"><rect width="${W}" height="${H}" fill="url(#dots-lit)" opacity="${t.dotsLit}" mask="url(#m-lit)"/></g>
  <rect class="glow" width="${W}" height="${H}" fill="url(#glow)"/>

  <g class="rise d1">
    <rect x="${pill.x + 0.5}" y="${pill.y + 0.5}" width="${pill.w}" height="${pill.h - 1}" rx="${(pill.h - 1) / 2}" fill="${t.surface}" stroke="${t.lineStrong}"/>
    <circle class="ripple" cx="${pill.x + 20}" cy="${pill.y + pill.h / 2}" r="4" fill="${t.accent}"/>
    <circle cx="${pill.x + 20}" cy="${pill.y + pill.h / 2}" r="4" fill="${t.accent}"/>
    <text class="pill-text" x="${pill.x + 34}" y="${pill.y + pill.h / 2 + 5.2}">${PILL_TEXT}</text>
  </g>
  <g class="rise d2">
    <text class="name" x="70" y="170">Omira Nimsath</text>
    <text class="name" x="70" y="240">Kularatne</text>
  </g>
  <text class="role rise d3" x="72" y="290">Computer Science undergraduate</text>
  <g class="rise d4">
    <text class="desc" x="72" y="330">Focused on DevOps and cloud: pipelines, containers</text>
    <text class="desc" x="72" y="358">and infrastructure as code.</text>
  </g>

  <g class="card">
    <path d="${cardPath}" fill="url(#card-fill)" stroke="${t.lineStrong}" filter="url(#lift)"/>
    <g clip-path="url(#card-clip)">
      <g transform="rotate(18 ${cx} ${cy})"><rect class="sheen" x="${card.x - 260}" y="${card.y - 120}" width="140" height="${card.s + 240}" fill="url(#sheen)"/></g>
    </g>
    <path class="edge" d="${cardPath}" fill="none" stroke="${t.accent}" stroke-width="1.5"/>

    <text class="on on-off" x="${cx}" y="${onBaseline}" text-anchor="middle" fill="none" stroke="${t.faint}" stroke-width="1.5">ON</text>
    <text class="on on-glow" x="${cx}" y="${onBaseline}" text-anchor="middle" fill="${t.accent}" filter="url(#blur)">ON</text>
    <text class="on on-lit" x="${cx}" y="${onBaseline}" text-anchor="middle" fill="${t.accent}">ON</text>

    <rect x="${toggle.x}" y="${toggle.y}" width="${toggle.w}" height="${toggle.h}" rx="${toggle.h / 2}" fill="${t.raised}" stroke="${t.lineStrong}"/>
    <rect class="track-on" x="${toggle.x}" y="${toggle.y}" width="${toggle.w}" height="${toggle.h}" rx="${toggle.h / 2}" fill="${t.accent}"/>
    <circle class="knob" cx="${knobX}" cy="${toggle.y + toggle.h / 2}" r="${knobR}" fill="${t.knob}" filter="url(#knob-shadow)"/>

    <path class="trace trace-body" d="${cardPath}" pathLength="100" fill="none" stroke="${t.accent}" stroke-width="7" stroke-linecap="round" stroke-dasharray="18 82" filter="url(#soft)" opacity="0"/>
    <path class="trace trace-body" d="${cardPath}" pathLength="100" fill="none" stroke="${t.accent}" stroke-width="2" stroke-linecap="round" stroke-dasharray="18 82" stroke-opacity=".7" opacity="0"/>
    <path class="trace trace-head" d="${cardPath}" pathLength="100" fill="none" stroke="${t.knob}" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="4 96" opacity="0"/>
  </g>
</g>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="23.5" fill="none" stroke="${t.line}"/>
</svg>
`;
}

for (const [name, t] of Object.entries(themes)) {
  const out = path.join(root, 'assets', `banner-${name}.svg`);
  fs.writeFileSync(out, svg(t));
  console.log(`${path.relative(root, out)}  ${(fs.statSync(out).size / 1024).toFixed(1)} KB`);
}
