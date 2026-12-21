import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const LANG_COLORS = {
  TypeScript: '#3178c6',
  JavaScript: '#f7df1e',
  Python: '#3572a5',
  Go: '#00add8',
  Rust: '#dea584',
  HTML: '#e34c26',
  CSS: '#663399',
  Shell: '#89e051',
  Dockerfile: '#384d54',
  'C++': '#f34b7d',
  C: '#555555',
  QML: '#44a51c',
  PLpgSQL: '#336791',
  HCL: '#844fba',
  PowerShell: '#012456',
  Astro: '#ff5d01',
  Ruby: '#701516',
  Java: '#b07219',
  Swift: '#f05138',
  Makefile: '#427819',
  CMake: '#da3434',
};

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickMotif(category = '', name = '') {
  const s = `${category} ${name}`.toLowerCase();
  if (/3d|astro|space|webgl|webgpu|graphics|sim/.test(s)) return 'orbit';
  if (/gis|map|forest|geo|topo|tree/.test(s)) return 'topo';
  if (/ai|agent|skill|mcp|llm/.test(s)) return 'nodes';
  if (/cloud|ecs|devops|infra|ansible|network|server/.test(s)) return 'hex';
  if (/design|brand|ui|art|music/.test(s)) return 'prism';
  return 'blocks';
}

function renderMotif(motif, accent, accent2, rand) {
  const cx = 600;
  const cy = 310;

  if (motif === 'orbit') {
    const rings = [110, 175, 240, 310]
      .map((r, idx) => {
        const angle = Math.round(rand() * 360);
        const px = (cx + Math.cos((angle * Math.PI) / 180) * r).toFixed(1);
        const py = (cy + Math.sin((angle * Math.PI) / 180) * (r * 0.42)).toFixed(1);
        return `
          <ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${(r * 0.42).toFixed(1)}"
            transform="rotate(${(-14 + idx * 5).toFixed(1)} ${cx} ${cy})"
            fill="none" stroke="${idx % 2 === 0 ? accent : accent2}" stroke-opacity="${(0.45 - idx * 0.08).toFixed(2)}" stroke-width="${idx === 0 ? 2 : 1.25}"/>
          <circle cx="${px}" cy="${py}" r="${(4 + (idx === 1 ? 3 : 0)).toFixed(1)}" fill="${idx % 2 === 0 ? '#F8FAFC' : accent}" opacity="0.88"/>`;
      })
      .join('');
    return `
      <g>
        <circle cx="${cx}" cy="${cy}" r="58" fill="url(#coreGlow)"/>
        <circle cx="${cx}" cy="${cy}" r="36" fill="${accent}" fill-opacity="0.22" stroke="${accent}" stroke-opacity="0.7" stroke-width="1.5"/>
        <circle cx="${cx}" cy="${cy}" r="18" fill="#F8FAFC" fill-opacity="0.9"/>
        ${rings}
      </g>`;
  }

  if (motif === 'topo') {
    const paths = [];
    for (let i = 0; i < 7; i++) {
      const rx = 95 + i * 54;
      const ry = 42 + i * 24;
      const offX = (rand() - 0.5) * 40;
      const offY = (rand() - 0.5) * 20;
      const d = `M ${(cx - rx + offX).toFixed(1)} ${(cy + offY).toFixed(1)}
        C ${(cx - rx * 0.7 + offX).toFixed(1)} ${(cy - ry * 1.3 + offY).toFixed(1)},
          ${(cx + rx * 0.4 + offX).toFixed(1)} ${(cy - ry * 1.1 + offY).toFixed(1)},
          ${(cx + rx + offX).toFixed(1)} ${(cy + offY * 0.5).toFixed(1)}
        C ${(cx + rx * 0.8 + offX).toFixed(1)} ${(cy + ry * 1.2 + offY).toFixed(1)},
          ${(cx - rx * 0.5 + offX).toFixed(1)} ${(cy + ry * 1.3 + offY).toFixed(1)},
          ${(cx - rx + offX).toFixed(1)} ${(cy + offY).toFixed(1)} Z`;
      paths.push(
        `<path d="${d}" fill="none" stroke="${i < 3 ? accent : accent2}" stroke-opacity="${(0.55 - i * 0.06).toFixed(2)}" stroke-width="${i === 1 ? 2 : 1.3}"/>`
      );
    }
    return `<g>${paths.join('')}<circle cx="${cx}" cy="${cy}" r="8" fill="${accent}"/><circle cx="${cx}" cy="${cy}" r="20" fill="none" stroke="${accent}" stroke-opacity="0.55" stroke-width="1.5"/></g>`;
  }

  if (motif === 'nodes') {
    const pts = [];
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + rand() * 0.25;
      const dist = 120 + rand() * 140;
      pts.push({
        x: cx + Math.cos(ang) * dist * 1.35,
        y: cy + Math.sin(ang) * dist * 0.75,
        r: 6 + rand() * 7,
      });
    }
    const edges = pts
      .map((p, i) => {
        const next = pts[(i + 1) % pts.length];
        return `<line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="${accent}" stroke-opacity="0.28" stroke-width="1.25"/>
          <line x1="${p.x.toFixed(1)}" y1="${p.y.toFixed(1)}" x2="${next.x.toFixed(1)}" y2="${next.y.toFixed(1)}" stroke="${accent2}" stroke-opacity="0.2" stroke-width="1"/>`;
      })
      .join('');
    const nodes = pts
      .map(
        (p, i) =>
          `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.r.toFixed(1)}" fill="#0F172A" stroke="${i % 2 === 0 ? accent : accent2}" stroke-width="2"/>
           <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${(p.r * 0.4).toFixed(1)}" fill="${i % 2 === 0 ? accent : '#F8FAFC'}"/>`
      )
      .join('');
    return `<g>${edges}${nodes}<circle cx="${cx}" cy="${cy}" r="36" fill="url(#coreGlow)" stroke="${accent}" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="14" fill="#F8FAFC" fill-opacity="0.92"/></g>`;
  }

  if (motif === 'hex') {
    const hexPts = (hx, hy, r) =>
      Array.from({ length: 6 }, (_, k) => {
        const a = (Math.PI / 3) * k - Math.PI / 6;
        return `${(hx + Math.cos(a) * r).toFixed(1)},${(hy + Math.sin(a) * r).toFixed(1)}`;
      }).join(' ');
    const offsets = [
      [0, 0, 1],
      [96, -54, 0.72],
      [-96, -54, 0.72],
      [96, 54, 0.6],
      [-96, 54, 0.6],
      [0, -108, 0.55],
      [0, 108, 0.55],
      [192, 0, 0.42],
      [-192, 0, 0.42],
    ];
    return `<g>${offsets
      .map(([dx, dy, op], idx) => {
        const stroke = idx % 2 === 0 ? accent : accent2;
        return `<polygon points="${hexPts(cx + dx, cy + dy, 52)}" fill="${stroke}" fill-opacity="${(op * 0.12).toFixed(2)}" stroke="${stroke}" stroke-opacity="${(op * 0.78).toFixed(2)}" stroke-width="${idx === 0 ? 2.2 : 1.3}"/>`;
      })
      .join('')}</g>`;
  }

  if (motif === 'prism') {
    return `<g>
      <polygon points="${cx},${cy - 150} ${cx + 155},${cy + 85} ${cx - 155},${cy + 85}" fill="${accent}" fill-opacity="0.1" stroke="${accent}" stroke-opacity="0.72" stroke-width="2"/>
      <polygon points="${cx},${cy - 150} ${cx + 155},${cy + 85} ${cx + 25},${cy + 25}" fill="${accent2}" fill-opacity="0.18" stroke="${accent2}" stroke-opacity="0.5" stroke-width="1.2"/>
      <polygon points="${cx},${cy - 150} ${cx - 155},${cy + 85} ${cx + 25},${cy + 25}" fill="#F8FAFC" fill-opacity="0.06" stroke="#E2E8F0" stroke-opacity="0.35" stroke-width="1"/>
      <line x1="${cx - 240}" y1="${cy - 40}" x2="${cx + 25}" y2="${cy - 15}" stroke="#F8FAFC" stroke-opacity="0.45" stroke-width="1.6"/>
      <line x1="${cx + 25}" y1="${cy - 15}" x2="${cx + 270}" y2="${cy - 75}" stroke="${accent}" stroke-opacity="0.65" stroke-width="2.5"/>
      <line x1="${cx + 25}" y1="${cy - 15}" x2="${cx + 270}" y2="${cy + 15}" stroke="${accent2}" stroke-opacity="0.55" stroke-width="2.5"/>
    </g>`;
  }

  // default: modular architectural blocks
  const blocks = [];
  for (let i = -3; i <= 3; i++) {
    const h = 65 + Math.round(rand() * 145);
    const bx = cx + i * 76 - 26;
    const by = cy + 100 - h;
    const fill = Math.abs(i) % 2 === 0 ? accent : accent2;
    blocks.push(`
      <rect x="${bx}" y="${by}" width="52" height="${h}" rx="8" fill="${fill}" fill-opacity="${(0.12 + (3 - Math.abs(i)) * 0.05).toFixed(2)}" stroke="${fill}" stroke-opacity="0.62" stroke-width="1.5"/>
      <rect x="${bx + 10}" y="${by + 12}" width="32" height="4" rx="2" fill="#F8FAFC" fill-opacity="0.45"/>
    `);
  }
  return `<g>${blocks.join('')}</g>`;
}

export function generateSvgThumbnail(repo = {}) {
  const name = String(repo.name || 'project');
  const displayName = String(repo.displayName || name);
  const category = String(repo.category || 'Engineering');
  const accent = /^#[0-9a-fA-F]{6}$/.test(repo.accentColor || '') ? repo.accentColor : '#38BDF8';
  const seed = hashString(`${name}:${category}`);
  const rand = seededRand(seed);
  const palette = ['#38BDF8', '#818CF8', '#34D399', '#F59E0B', '#A855F7', '#F43F5E', '#22D3EE'];
  const accent2 = palette[(seed >>> 4) % palette.length] === accent ? '#818CF8' : palette[(seed >>> 4) % palette.length];
  const motif = pickMotif(category, name);

  // Embedded mini commit activity waveform
  const series = Array.isArray(repo.activitySeries) && repo.activitySeries.length === 12
    ? repo.activitySeries
    : Array.from({ length: 12 }, () => Math.round(rand() * 6));
  const maxVal = Math.max(1, ...series);
  const wavePts = series.map((v, idx) => {
    const x = 90 + (idx / 11) * 1020;
    const y = 602 - (v / maxVal) * 58;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const areaPath = `M 90,612 L ${wavePts.join(' L ')} L 1110,612 Z`;

  // Proportional language bar along bottom edge
  const langs = Array.isArray(repo.languages) && repo.languages.length > 0
    ? repo.languages
    : [{ name: repo.primaryLanguage || 'Code', percent: 100, color: accent }];
  let barX = 0;
  const langBars = langs
    .map((l) => {
      const w = (Math.max(0, Number(l.percent) || 0) / 100) * 1200;
      const col = l.color || LANG_COLORS[l.name] || accent;
      const rect = `<rect x="${barX.toFixed(1)}" y="663" width="${w.toFixed(1)}" height="12" fill="${escapeXml(col)}"/>`;
      barX += w;
      return rect;
    })
    .join('');

  const monogram = escapeXml(
    displayName
      .replace(/[^A-Za-z0-9]+/g, ' ')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || 'GH'
  );

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" width="1200" height="675" role="img" aria-label="${escapeXml(displayName)}">
  <defs>
    <radialGradient id="bgGlow1" cx="28%" cy="24%" r="65%">
      <stop offset="0%" stop-color="${escapeXml(accent)}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#0B101B" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="bgGlow2" cx="80%" cy="76%" r="55%">
      <stop offset="0%" stop-color="${escapeXml(accent2)}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#0B101B" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="coreGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${escapeXml(accent)}" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="${escapeXml(accent)}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="waveFill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${escapeXml(accent)}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="${escapeXml(accent)}" stop-opacity="0.01"/>
    </linearGradient>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#94A3B8" stroke-opacity="0.08" stroke-width="1"/>
      <circle cx="0" cy="0" r="1.2" fill="#94A3B8" fill-opacity="0.2"/>
    </pattern>
  </defs>

  <rect width="1200" height="675" fill="#0B101B"/>
  <rect width="1200" height="675" fill="url(#grid)"/>
  <rect width="1200" height="675" fill="url(#bgGlow1)"/>
  <rect width="1200" height="675" fill="url(#bgGlow2)"/>

  <!-- Subtle architectural frame -->
  <rect x="42" y="42" width="1116" height="585" rx="20" fill="none" stroke="#94A3B8" stroke-opacity="0.14" stroke-width="1.25"/>
  <rect x="76" y="74" width="64" height="64" rx="16" fill="#0F172A" fill-opacity="0.72" stroke="${escapeXml(accent)}" stroke-opacity="0.45" stroke-width="1.5"/>
  <text x="108" y="114" text-anchor="middle" fill="#F1F5F9" font-family="Space Grotesk, Inter, system-ui, sans-serif" font-size="22" font-weight="700" letter-spacing="1">${monogram}</text>

  <!-- Procedural architectural motif -->
  ${renderMotif(motif, escapeXml(accent), escapeXml(accent2), rand)}

  <!-- Mini activity waveform -->
  <path d="${areaPath}" fill="url(#waveFill)"/>
  <polyline points="${wavePts.join(' ')}" fill="none" stroke="${escapeXml(accent)}" stroke-opacity="0.78" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>

  <!-- Bottom language composition bar -->
  <rect x="0" y="663" width="1200" height="12" fill="#1E293B"/>
  ${langBars}
</svg>
`;
}

// Standalone CLI execution for quick testing
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const inputArg = args[0] || '{"name":"sample-project","displayName":"Sample Project","category":"AI Agents","accentColor":"#38BDF8"}';
  const outPath = args[1] || null;
  let repoObj;
  try {
    repoObj = JSON.parse(inputArg);
  } catch {
    repoObj = { name: inputArg, displayName: inputArg, category: 'Engineering', accentColor: '#38BDF8' };
  }
  const svg = generateSvgThumbnail(repoObj);
  if (outPath) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, svg, 'utf8');
    console.log(`Generated ${outPath} (${svg.length} bytes)`);
  } else {
    process.stdout.write(svg);
  }
}
