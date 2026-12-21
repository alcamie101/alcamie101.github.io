import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..', 'assets', 'architecture');
fs.mkdirSync(OUT_DIR, { recursive: true });

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapSvg({ id, title, subtitle, badge, accent, accent2, body }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" width="1200" height="675" role="img" aria-label="${esc(title)} architecture diagram">
  <defs>
    <radialGradient id="g1-${id}" cx="16%" cy="14%" r="58%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#0B101B" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="g2-${id}" cx="86%" cy="88%" r="54%">
      <stop offset="0%" stop-color="${accent2}" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#0B101B" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grid-${id}" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#94A3B8" stroke-opacity="0.065" stroke-width="1"/>
      <circle cx="0" cy="0" r="1" fill="#94A3B8" fill-opacity="0.18"/>
    </pattern>
    <marker id="arr-${id}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
      <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="${accent}"/>
    </marker>
    <marker id="arr2-${id}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
      <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="${accent2}"/>
    </marker>
    <marker id="arrm-${id}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
      <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="#94A3B8"/>
    </marker>
  </defs>

  <rect width="1200" height="675" fill="#0B101B"/>
  <rect width="1200" height="675" fill="url(#grid-${id})"/>
  <rect width="1200" height="675" fill="url(#g1-${id})"/>
  <rect width="1200" height="675" fill="url(#g2-${id})"/>

  <!-- Outer frame -->
  <rect x="20" y="20" width="1160" height="635" rx="16" fill="none" stroke="#94A3B8" stroke-opacity="0.18" stroke-width="1.25"/>

  <!-- Header -->
  <rect x="44" y="42" width="5" height="44" rx="2.5" fill="${accent}"/>
  <text x="62" y="61" fill="#F8FAFC" font-family="Space Grotesk, Inter, system-ui, sans-serif" font-size="21" font-weight="700" letter-spacing="-0.3">${esc(title)}</text>
  <text x="62" y="81" fill="#94A3B8" font-family="Inter, system-ui, sans-serif" font-size="12.5" font-weight="500">${esc(subtitle)}</text>

  <g transform="translate(1156, 50)">
    <rect x="${-Math.max(132, badge.length * 8.1 + 32)}" y="0" width="${Math.max(132, badge.length * 8.1 + 32)}" height="28" rx="14" fill="#0F172A" fill-opacity="0.9" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.2"/>
    <text x="${-Math.max(132, badge.length * 8.1 + 32) / 2}" y="18" text-anchor="middle" fill="${accent}" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10.5" font-weight="600" letter-spacing="0.6">${esc(badge)}</text>
  </g>

  <line x1="44" y1="100" x2="1156" y2="100" stroke="#94A3B8" stroke-opacity="0.14" stroke-width="1"/>

  ${body}

  <!-- Footer watermark bar -->
  <text x="44" y="636" fill="#64748B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="9.5" letter-spacing="0.4">ALCAMIE101.GITHUB.IO · SYSTEM ARCHITECTURE BLUEPRINT</text>
  <text x="1156" y="636" text-anchor="end" fill="#64748B" font-family="JetBrains Mono, ui-monospace, monospace" font-size="9.5" letter-spacing="0.4">16:9 VECTOR DIAGRAM</text>
</svg>
`;
}

function tier(x, y, w, h, label, color = '#38BDF8') {
  return `
  <g>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#0F172A" fill-opacity="0.72" stroke="${color}" stroke-opacity="0.28" stroke-width="1.2"/>
    <line x1="${x + 14}" y1="${y}" x2="${x + Math.min(w - 14, 96)}" y2="${y}" stroke="${color}" stroke-opacity="0.85" stroke-width="2.5" stroke-linecap="round"/>
    <text x="${x + 14}" y="${y + 22}" fill="${color}" font-family="JetBrains Mono, ui-monospace, monospace" font-size="10" font-weight="600" letter-spacing="0.8">${esc(label.toUpperCase())}</text>
  </g>`;
}

function node(x, y, w, h, title, lines = [], color = '#38BDF8', options = {}) {
  const titleSize = options.titleSize || 12.5;
  const lineSize = options.lineSize || 10.2;
  const startY = y + (lines.length === 0 ? h / 2 + 4 : 23);
  const lineEls = lines
    .map(
      (ln, idx) =>
        `<text x="${x + w / 2}" y="${startY + 16 + idx * 14}" text-anchor="middle" fill="#94A3B8" font-family="JetBrains Mono, ui-monospace, monospace" font-size="${lineSize}">${esc(ln)}</text>`
    )
    .join('');
  return `
  <g>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="#111C32" fill-opacity="0.96" stroke="${color}" stroke-opacity="${options.strong ? '0.68' : '0.36'}" stroke-width="${options.strong ? '1.6' : '1.15'}"/>
    <rect x="${x}" y="${y + 9}" width="3" height="${Math.max(12, h - 18)}" rx="1.5" fill="${color}" fill-opacity="0.88"/>
    <text x="${x + w / 2}" y="${startY}" text-anchor="middle" fill="#F1F5F9" font-family="Space Grotesk, Inter, system-ui, sans-serif" font-size="${titleSize}" font-weight="600">${esc(title)}</text>
    ${lineEls}
  </g>`;
}

function pill(x, y, text, color = '#94A3B8') {
  const w = Math.max(40, text.length * 6.2 + 14);
  return `
  <g>
    <rect x="${x - w / 2}" y="${y - 9}" width="${w}" height="18" rx="9" fill="#0B101B" fill-opacity="0.95" stroke="${color}" stroke-opacity="0.45" stroke-width="1"/>
    <text x="${x}" y="${y + 3.5}" text-anchor="middle" fill="${color}" font-family="JetBrains Mono, ui-monospace, monospace" font-size="9" font-weight="600">${esc(text)}</text>
  </g>`;
}

function arrow(id, d, variant = 'primary', label = null, lx = 0, ly = 0, dashed = false) {
  const stroke = variant === 'secondary' ? 'var(--c2)' : variant === 'muted' ? '#64748B' : 'var(--c1)';
  const marker = variant === 'secondary' ? `url(#arr2-${id})` : variant === 'muted' ? `url(#arrm-${id})` : `url(#arr-${id})`;
  const dashAttr = dashed ? ' stroke-dasharray="5 4"' : '';
  return `<path d="${d}" fill="none" stroke="${stroke}" stroke-opacity="${variant === 'muted' ? '0.68' : '0.85'}" stroke-width="1.6"${dashAttr} marker-end="${marker}"/>${label ? pill(lx, ly, label, variant === 'muted' ? '#94A3B8' : stroke) : ''}`;
}

function renderDiagram(spec) {
  const c1 = spec.accent;
  const c2 = spec.accent2;
  const rawBody = spec.build(spec.id, c1, c2)
    .replaceAll('var(--c1)', c1)
    .replaceAll('var(--c2)', c2);
  const svg = wrapSvg({
    id: spec.id,
    title: spec.title,
    subtitle: spec.subtitle,
    badge: spec.badge,
    accent: c1,
    accent2: c2,
    body: rawBody,
  });
  const outPath = path.join(OUT_DIR, `${spec.file}.svg`);
  fs.writeFileSync(outPath, svg, 'utf8');
  return outPath;
}

const DIAGRAMS = [
  // 1. CompanySmith
  {
    id: 'cs',
    file: 'companysmith',
    title: 'CompanySmith — System Architecture',
    subtitle: 'Multi-tenant startup creation studio · Go + React + PostgreSQL Row-Level Security',
    badge: 'GO · REACT · POSTGRESQL',
    accent: '#34D399',
    accent2: '#38BDF8',
    build: (id, c1, c2) => [
      tier(44, 126, 200, 474, 'Edge & Routing', c2),
      node(62, 174, 164, 86, 'Founders & Browser', ['Startup workspace', '6-stage guided wizard', 'support experience'], c2),
      node(62, 290, 164, 86, 'Operators', ['Operations Console', 'Role-gated workspace', 'service diagnostics'], '#F59E0B'),
      node(62, 412, 164, 108, 'Edge Reverse Proxy & LB', ['HTTPS routing', 'isolated previews', 'API gateway layer'], c2, { strong: true }),

      tier(276, 126, 240, 474, 'Frontend Application', c2),
      node(294, 178, 204, 100, 'Web Application SPA', ['React + Vite', 'Guided setup wizard', '50-state catalog UI'], c2, { strong: true }),
      node(294, 304, 204, 86, 'Operations Console', ['Role-gated admin UI', 'Support triage & queues', 'Platform configuration'], '#F59E0B'),
      node(294, 416, 204, 96, 'Venture Preview Host', ['Isolated preview host', 'Generated site rendering', 'Entitled document kit'], c1),

      tier(548, 126, 336, 474, 'Go Backend Services (Distroless)', c1),
      node(566, 168, 300, 68, 'API & Auth Middleware', ['Session auth · MFA · RBAC'], c1, { strong: true }),
      node(566, 254, 142, 64, 'Workflow', ['6-stage flow', 'orchestrator'], c1),
      node(724, 254, 142, 64, 'Jurisdiction', ['51-state catalog', 'entitlements'], c1),
      node(566, 334, 142, 64, 'Compliance Gate', ['Zero-Vault', 'human review'], '#F59E0B'),
      node(724, 334, 142, 64, 'Provisioning', ['Entity setup', 'workflows'], c1),
      node(566, 414, 142, 64, 'Support Inbox', ['Ticketing', 'operator flows'], c2),
      node(724, 414, 142, 64, 'Telemetry', ['Audit logs', 'health probes'], c2),
      node(566, 496, 300, 74, 'AI Model Router & Secrets Layer', ['Multi-tier LLM orchestration · managed keys'], '#A855F7', { strong: true }),

      tier(916, 126, 240, 474, 'Data & AI Stack', '#A855F7'),
      node(934, 178, 204, 114, 'PostgreSQL', ['Row-Level Security', 'Tenant-isolated data', 'Managed migrations'], c1, { strong: true }),
      node(934, 326, 204, 110, 'Multi-Tier LLM Stack', ['Fast draft tier', 'Balanced reasoning tier', 'High-fidelity tier'], '#A855F7', { strong: true }),
      node(934, 466, 204, 96, 'Serverless Cloud Runtime', ['Stateless multi-replica', 'Minimal runtime images', 'Managed secret injection'], c2),

      arrow(id, 'M 144 260 L 144 412', 'secondary'),
      arrow(id, 'M 226 333 L 294 333', 'muted'),
      arrow(id, 'M 226 446 L 294 228', 'secondary', 'SPA', 260, 326),
      arrow(id, 'M 226 466 L 294 466', 'primary', 'Host*', 260, 488),
      arrow(id, 'M 498 228 L 566 202', 'primary', 'REST', 532, 198),
      arrow(id, 'M 498 347 L 566 210', 'muted'),
      arrow(id, 'M 498 464 L 566 368', 'primary'),
      arrow(id, 'M 866 202 L 934 226', 'primary', 'RLS', 900, 196),
      arrow(id, 'M 866 532 L 934 388', 'secondary', 'HTTPS', 900, 444),
      arrow(id, 'M 866 446 L 934 510', 'muted', 'metrics', 900, 496, true),
    ].join(''),
  },

  // 2. TreeFarm
  {
    id: 'tf',
    file: 'treefarm',
    title: 'TreeFarm — 3-Plane GIS & Underwriting SaaS',
    subtitle: 'Multi-tenant timberland platform · Go Serverless + PostGIS RLS + Earth Engine',
    badge: 'GO · POSTGIS · MAPLIBRE',
    accent: '#22C55E',
    accent2: '#F59E0B',
    build: (id, c1, c2) => [
      tier(44, 124, 300, 312, 'Client SPA (CDN · React + TS)', c1),
      node(62, 166, 264, 72, 'Plane 1: Owner & Investor Studio', ['MapLibre GL · Deck.gl · Terra Draw'], c1, { strong: true }),
      node(62, 252, 264, 72, 'Plane 2: Organization Management', ['Team RBAC · Modules · Billing'], c2),
      node(62, 338, 264, 72, 'Plane 3: Platform Operations', ['Observability · Governance · Audit'], '#38BDF8'),

      tier(44, 456, 300, 144, 'Edge & Identity', '#38BDF8'),
      node(62, 498, 264, 80, 'Edge WAF + HTTPS Load Balancer', ['Federated Auth · SSO · Scoped Guest Links'], '#38BDF8', { strong: true }),

      tier(376, 124, 344, 476, 'Go Serverless Compute', c1),
      node(394, 168, 308, 92, 'Go API Service', ['Minimal container runtime', 'Auth · Tenant Isolation · Module Gating'], c1, { strong: true }),
      node(394, 290, 308, 72, 'Event Bus & Task Queue', ['Async job dispatch & webhook fan-out'], c2),
      node(394, 392, 308, 102, 'Async Worker Jobs', ['EO Scans · Crown Detection', 'Stumpage Refresh · PDF Packs'], c1, { strong: true }),
      node(394, 514, 308, 64, 'Modular Plugin Interface', ['Swappable GIS, Billing & Email plugins'], '#A855F7'),

      tier(752, 124, 404, 476, 'Persistence, GIS & External APIs', c2),
      node(770, 168, 180, 92, 'Managed PostGIS', ['Spatial DB', 'Tenant-scoped RLS'], c1, { strong: true }),
      node(962, 168, 176, 92, 'Object Storage', ['EO chips · PDFs', 'media artifacts'], '#38BDF8'),
      node(770, 284, 368, 74, 'Earth Engine API', ['Satellite Imagery · LiDAR Elevation Models'], c2, { strong: true }),
      node(770, 376, 180, 74, 'Multimodal AI', ['Vision · Grounding'], '#A855F7'),
      node(962, 376, 176, 74, 'Maps & Routing API', ['Places · Routes · Elev'], '#38BDF8'),
      node(770, 468, 180, 102, 'Public Federal GIS', ['USDA SSURGO Soils', 'USFWS NWI · FEMA'], c1),
      node(962, 468, 176, 102, 'Subscription Billing', ['Plans · Credit Packs', 'Signed Webhooks'], c2),

      arrow(id, 'M 194 410 L 194 498', 'muted', 'Auth', 194, 444),
      arrow(id, 'M 326 538 L 394 220', 'primary', 'HTTPS', 360, 344),
      arrow(id, 'M 548 260 L 548 290', 'secondary'),
      arrow(id, 'M 548 362 L 548 392', 'primary', 'Tasks', 548, 377),
      arrow(id, 'M 702 204 L 770 204', 'primary', 'RLS', 736, 188),
      arrow(id, 'M 702 426 L 770 228', 'primary'),
      arrow(id, 'M 702 440 L 770 322', 'secondary', 'REST', 736, 368),
      arrow(id, 'M 702 456 L 770 412', 'muted'),
      arrow(id, 'M 702 472 L 770 518', 'muted'),
      arrow(id, 'M 1050 570 L 1050 588 L 736 588 L 736 238 L 702 238', 'secondary', 'Hook', 880, 588, true),
    ].join(''),
  },

  // 3. Tercel Labs
  {
    id: 'tl',
    file: 'tercel-labs',
    title: 'Tercel Labs — Brand System & Asset Architecture',
    subtitle: 'Static design bible, interactive icon exploration gallery & automated icon exports',
    badge: 'VANILLA JS · DESIGN TOKENS',
    accent: '#F97316',
    accent2: '#E2E8F0',
    build: (id, c1, c2) => [
      tier(44, 134, 300, 446, 'Design Data Layer', c1),
      node(66, 190, 256, 98, 'Icon Catalog Data', ['Structured icon metadata', 'Multi-family organization', 'Surface & scale specs'], c1, { strong: true }),
      node(66, 326, 256, 102, 'Brand Spec Data', ['Swoop geometry specs', 'Color tokens & contrast', 'Typography & grid rules'], c2, { strong: true }),
      node(66, 462, 256, 86, 'Concept Seed Asset', ['Original studio visual seed', 'Master falcon-wing mark'], '#94A3B8'),

      tier(402, 134, 396, 446, 'Interactive Web Showcase', c1),
      node(426, 190, 348, 122, 'Icon Exploration Gallery', ['Interactive web showcase', 'Category filters · live preview sizes', 'Dark/light background comparison'], c1, { strong: true }),
      node(426, 356, 348, 122, 'Swoop Brand Design Bible', ['Interactive token swatches & type scale', 'Logo clear-space & usage guidelines', 'Downloadable CSS design tokens'], c2, { strong: true }),
      node(426, 504, 348, 52, 'Zero-Build Static Delivery', ['Runs directly in any browser'], '#34D399'),

      tier(856, 134, 300, 446, 'Asset Export Pipeline', '#38BDF8'),
      node(878, 190, 256, 96, 'Favicon & App Icon Kit', ['16 · 32 · 48 · 192 · 512px', 'apple-touch & maskable'], '#38BDF8', { strong: true }),
      node(878, 320, 256, 96, 'Social Preview Pipeline', ['Dark & light OpenGraph', 'social share cards'], c1),
      node(878, 450, 256, 96, 'Vector Mark Families', ['Categorized SVG/PNG marks', 'Multi-variant studio sets'], c2),

      arrow(id, 'M 322 238 L 426 238', 'primary', 'loads', 374, 222),
      arrow(id, 'M 322 378 L 426 406', 'secondary', 'tokens', 374, 372),
      arrow(id, 'M 322 505 L 426 456', 'muted', 'ref', 374, 496, true),
      arrow(id, 'M 774 238 L 878 238', 'primary', 'export', 826, 222),
      arrow(id, 'M 774 396 L 878 368', 'secondary', 'render', 826, 364),
      arrow(id, 'M 774 438 L 878 498', 'muted', 'assets', 826, 488),
    ].join(''),
  },

  // 4. LastWarCommanderHQ
  {
    id: 'lw',
    file: 'LastWarCommanderHQ',
    title: 'Last War Commander HQ — Serverless Architecture',
    subtitle: 'Real-time tactical squad optimizer · Static Edge SPA + Serverless Cloud Backend',
    badge: 'REACT · SERVERLESS · NOSQL',
    accent: '#EAB308',
    accent2: '#22D3EE',
    build: (id, c1, c2) => [
      tier(44, 128, 286, 468, 'Static Edge Hosting (SPA)', c1),
      node(64, 174, 246, 94, 'Web Application SPA', ['React + TypeScript + Vite', 'Tailwind CSS · i18n'], c1, { strong: true }),
      node(64, 290, 246, 86, 'Hero & Survivor Studio', ['50-Hero roster · progression UI', 'Survivor portrait grid'], c1),
      node(64, 398, 246, 80, 'Squad & Gear Planner', ['Multi-march PvP / PvM view', 'CSV / Sheets sync'], c2),
      node(64, 498, 246, 74, 'Cloud Auth & Sync', ['Managed Auth + live state'], '#34D399'),

      tier(366, 128, 430, 468, 'Serverless Cloud Functions', c2),
      node(386, 172, 390, 74, 'HTTPS API & Scheduled Functions', ['Validated, role-gated endpoints & jobs'], c2, { strong: true }),
      node(386, 268, 186, 72, 'Combat & Squad Optimizer', ['Multi-squad synergy', 'combat math engine'], c1),
      node(590, 268, 186, 72, 'Power & Progression', ['Hero & star calculations', 'resource modeling'], c1),
      node(386, 358, 186, 72, 'Alliance Analytics', ['Event coordination', 'roster aggregation'], c2),
      node(590, 358, 186, 72, 'Tactical Roadmap', ['Upgrade prioritization', 'scenario planning'], c2),
      node(386, 450, 390, 62, 'Quota & Webhook Verification Layer', ['Rate limiting · signature checks · input guards'], '#A855F7'),
      node(386, 526, 390, 52, 'Bot & Scheduled Automation', ['Periodic sync & chat integrations'], '#FB7185'),

      tier(832, 128, 324, 468, 'Data & External Services', '#A855F7'),
      node(852, 174, 284, 96, 'Managed NoSQL Cloud DB', ['Rule-protected collections', 'Real-time user & alliance sync'], c1, { strong: true }),
      node(852, 294, 284, 86, 'Vision AI OCR Pipeline', ['Screenshot roster ingestion', 'Credit-metered processing'], '#A855F7', { strong: true }),
      node(852, 404, 284, 82, 'Chat Bot & Webhooks', ['Interactive commands & alerts'], '#5865F2'),
      node(852, 508, 284, 68, 'Subscription Billing', ['Tiered plans & credit packs'], c2),

      arrow(id, 'M 310 220 L 386 208', 'primary', 'HTTPS', 348, 198),
      arrow(id, 'M 310 534 L 852 222', 'muted', 'Realtime', 580, 120, true),
      arrow(id, 'M 776 210 L 852 210', 'primary', 'SDK', 814, 194),
      arrow(id, 'M 776 480 L 852 336', 'secondary', 'OCR', 814, 390),
      arrow(id, 'M 776 552 L 852 446', 'muted', 'Bot', 814, 488),
      arrow(id, 'M 852 542 L 776 492', 'secondary', 'Hook', 814, 536, true),
    ].join(''),
  },

  // 5. RayClayPrint
  {
    id: 'rcp',
    file: 'RayClayPrint',
    title: 'RayClayPrint — Hybrid WebGPU + Rust Architecture',
    subtitle: 'Browser-native SDF 3D modeling studio paired with a Rust geometry & API backend',
    badge: 'WEBGPU · RUST · WASM',
    accent: '#A855F7',
    accent2: '#FB7185',
    build: (id, c1, c2) => [
      tier(44, 128, 190, 468, 'Edge / TLS', '#38BDF8'),
      node(60, 224, 158, 108, 'TLS Edge Proxy', ['HTTPS termination', 'Secure Context for', 'WebGPU Compute'], '#38BDF8', { strong: true }),
      node(60, 386, 158, 86, 'Static Edge CDN', ['Production SPA', 'global edge delivery'], '#F59E0B'),

      tier(264, 128, 396, 468, 'Frontend Web Studio (React + TS)', c1),
      node(284, 174, 356, 86, 'Stage A · WebGPU Compute Bake', ['CSG primitive tree → 3D volume textures', 'Hardware-accelerated field evaluation'], c1, { strong: true }),
      node(284, 282, 356, 94, 'Stage B · O(1) Raymarcher', ['Trilinear skip + analytic SDF normals', 'GGX PBR · HDR envmaps · GI shadows'], c1, { strong: true }),
      node(284, 396, 170, 74, 'CPU Canvas2D Fallback', ['Graceful fallback if', 'WebGPU unavailable'], '#94A3B8'),
      node(470, 396, 170, 74, 'In-Browser WASM', ['Client bounds & local', 'STL mesh export'], '#DEA584', { strong: true }),
      node(284, 492, 356, 78, '3D Studio UI & State', ['Transform gizmos · Materials · Workspace'], c2),

      tier(690, 128, 466, 468, 'Rust Backend Workspace', '#DEA584'),
      node(710, 172, 426, 76, 'Rust REST API Service', ['Async STL export · media validation · webhooks'], '#DEA584', { strong: true }),
      node(710, 272, 204, 82, 'Geometry Engine', ['Analytic SDF evaluator', 'Marching Tetrahedra STL'], c2, { strong: true }),
      node(932, 272, 204, 82, 'Shared Scene Schema', ['Typed serialization', '1:1 frontend parity'], c1),
      node(710, 376, 134, 72, 'Auth & Access', ['Identity checks', 'role guards'], '#38BDF8'),
      node(856, 376, 134, 72, 'Persistence', ['Project &', 'scene state'], '#34D399'),
      node(1002, 376, 134, 72, 'Catalogs', ['Materials', '& presets'], '#F59E0B'),
      node(710, 480, 206, 90, 'Project & Mesh Storage', ['Persisted scenes &', 'binary .STL artifacts'], '#34D399'),
      node(932, 480, 204, 90, 'Cloud Sync & Billing', ['Multi-user sync, rules', '& subscription hooks'], '#38BDF8'),

      arrow(id, 'M 218 278 L 284 218', 'primary', 'TLS', 250, 232),
      arrow(id, 'M 218 428 L 284 520', 'muted'),
      arrow(id, 'M 462 260 L 462 282', 'primary'),
      arrow(id, 'M 640 520 L 710 212', 'secondary', 'REST', 674, 344),
      arrow(id, 'M 812 248 L 812 272', 'primary'),
      arrow(id, 'M 1034 248 L 1034 272', 'primary'),
      arrow(id, 'M 914 313 L 932 313', 'muted'),
      arrow(id, 'M 640 432 L 710 318', 'muted', 'shared', 674, 396, true),
      arrow(id, 'M 812 448 L 812 480', 'primary'),
      arrow(id, 'M 1034 448 L 1034 480', 'secondary'),
    ].join(''),
  },

  // 6. Zook Astro
  {
    id: 'za',
    file: 'zook-astro',
    title: 'Zook Astro — 3D Astrophysics Engine Architecture',
    subtitle: 'Modular React Three Fiber galactic sector simulator · procedural planets & Web Audio',
    badge: 'THREE.JS · R3F · TYPESCRIPT',
    accent: '#6366F1',
    accent2: '#FBBF24',
    build: (id, c1, c2) => [
      tier(44, 130, 326, 464, 'Procedural Generation (core/generation)', c1),
      node(66, 178, 282, 72, 'prng.ts + imf.ts', ['Lehmer PRNG · Box-Muller · IMF CDF'], c1),
      node(66, 272, 282, 74, 'morphology.ts', ['Disk · Core · 14 Clusters · Halo Arms'], c1, { strong: true }),
      node(66, 368, 282, 74, 'planets.ts', ['Multi-planet orbits & geophysical telemetry'], c2),
      node(66, 464, 282, 86, 'sector.ts Orchestrator', ['Unified star catalog & system seeds', 'Typed via types/astrophysics.ts'], '#38BDF8', { strong: true }),

      tier(414, 130, 348, 464, 'Astrophysics Core (core/astrophysics)', c2),
      node(436, 184, 304, 82, 'classifier.ts', ['Morgan-Keenan spectral class', 'Yerkes luminosity classification'], c2, { strong: true }),
      node(436, 290, 304, 82, 'evolution.ts', ['Empirical ZAMS grid & Hermite curves', 'Main-sequence → giant tracks'], c1),
      node(436, 396, 304, 80, 'constants.ts', ['Solar/SI constants · Kopparapu HZ flux'], '#34D399'),
      node(436, 500, 304, 68, 'colors.ts', ['Blackbody Teff → RGB glow mapping'], '#FB7185'),

      tier(806, 130, 350, 464, '3D Viewport, Audio & HUD (R3F)', '#38BDF8'),
      node(828, 178, 306, 98, 'Galactic Sector 3D', ['180k pinpoint Milky Way stars', 'Volumetric nebulae & dust clouds'], c1, { strong: true }),
      node(828, 300, 306, 98, 'Circumstellar 3D View', ['Procedural planet shaders', 'Solar raytracing & orbital ellipses'], c2, { strong: true }),
      node(828, 422, 306, 68, 'Generative Cosmic Audio', ['Spatial reverb · Web Audio synth'], '#A855F7'),
      node(828, 512, 306, 58, 'App.tsx + Glassmorphism HUD', ['Population filters & evolution controls'], '#34D399'),

      arrow(id, 'M 207 250 L 207 272', 'primary'),
      arrow(id, 'M 207 346 L 207 368', 'primary'),
      arrow(id, 'M 207 442 L 207 464', 'secondary'),
      arrow(id, 'M 348 506 L 436 226', 'primary', 'physics', 392, 358),
      arrow(id, 'M 348 506 L 436 330', 'muted'),
      arrow(id, 'M 740 226 L 828 226', 'secondary', 'class', 784, 210),
      arrow(id, 'M 740 330 L 828 346', 'primary', 'tracks', 784, 322),
      arrow(id, 'M 740 534 L 828 370', 'muted'),
      arrow(id, 'M 981 276 L 981 300', 'secondary', 'select', 981, 288),
    ].join(''),
  },

  // 7. Polling App
  {
    id: 'pa',
    file: 'polling-app',
    title: 'Polling App — Component & Data Architecture',
    subtitle: 'Lightweight client-side US election polling simulator & interactive state map',
    badge: 'TYPESCRIPT · REACT',
    accent: '#3B82F6',
    accent2: '#EF4444',
    build: (id, c1, c2) => [
      tier(56, 158, 320, 404, 'Statistical Model Layer', c1),
      node(82, 218, 268, 96, 'state-data-utils.ts', ['statePopulations (50 US states)', 'regionalBaselines (demMin/Max)'], c1, { strong: true }),
      node(82, 344, 268, 86, 'calculateStateSampleSize()', ['Population-weighted sample sizing'], '#34D399'),
      node(82, 456, 268, 80, 'generateStatePolling()', ['Synthesizes dem / rep / margin'], c2),

      tier(440, 158, 320, 404, 'State Orchestrator', '#A855F7'),
      node(466, 224, 268, 120, 'election-dashboard.tsx', ['React useState<PollData[]>', 'generateTestData() action', 'National & margin aggregation'], '#A855F7', { strong: true }),
      node(466, 384, 268, 134, 'PollData Contract', ['state · stateName · region', 'sampleSize · democrat', 'republican · margin'], c1),

      tier(824, 158, 320, 404, 'Visualization Layer', c2),
      node(850, 224, 268, 132, 'us-state-map.ts', ['<StateMap /> component', 'Interactive US SVG geometry', 'Color scale by polling margin'], c2, { strong: true }),
      node(850, 396, 268, 122, 'Dashboard Controls', ['Regenerate polls trigger', 'Blue/Red lean summary cards', 'setup-tedting-environment.md'], c1),

      arrow(id, 'M 350 266 L 466 266', 'primary', 'baselines', 408, 248),
      arrow(id, 'M 350 388 L 466 300', 'muted'),
      arrow(id, 'M 350 496 L 466 320', 'secondary', 'polls', 408, 412),
      arrow(id, 'M 734 284 L 850 284', 'secondary', 'props', 792, 268),
      arrow(id, 'M 734 452 L 850 452', 'primary', 'state', 792, 436),
    ].join(''),
  },

  // 8. ServiceNow MID on AWS ECS
  {
    id: 'sn',
    file: 'servicenow-mid-ecs-deployment',
    title: 'ServiceNow MID on AWS ECS — Infra Architecture',
    subtitle: 'Automated container deployment via Python CLI, Terraform IaC, SSM & GitHub Actions',
    badge: 'PYTHON · TERRAFORM · AWS ECS',
    accent: '#FB923C',
    accent2: '#14B8A6',
    build: (id, c1, c2) => [
      tier(44, 128, 276, 468, 'CI/CD & Automation CLI', c1),
      node(64, 174, 236, 78, 'GitHub Actions CI/CD', ['Multi-env pipeline + pytest suite'], c1, { strong: true }),
      node(64, 276, 236, 98, 'src/scripts/ CLI', ['setup_params.py · build.py', 'deploy.py · rollback.py'], c1),
      node(64, 398, 236, 86, 'src/deployment/', ['mid_server.py', 'parameter_store.py'], c2),
      node(64, 504, 236, 70, 'docker/Dockerfile', ['MID Server container image'], '#38BDF8'),

      tier(356, 128, 264, 468, 'Infrastructure as Code', '#A855F7'),
      node(376, 184, 224, 118, 'terraform/', ['main.tf · ecs.tf', 'variables.tf · outputs.tf', 'AWS ECS task & service'], '#A855F7', { strong: true }),
      node(376, 336, 224, 96, 'Environment Vars', ['dev.tfvars · stage.tfvars', 'prod.tfvars'], c1),
      node(376, 466, 224, 98, 'src/aws_utils/ (boto3)', ['ec2.py · ecs.py', 'iam.py · ssm.py'], c2),

      tier(656, 128, 304, 468, 'AWS Cloud Environment', c2),
      node(676, 178, 264, 78, 'IAM Roles & Policies', ['Task & execution least privilege'], '#F59E0B'),
      node(676, 278, 264, 82, 'SSM Parameter Store', ['Encrypted MID credentials', 'Instance URL & secrets'], c1, { strong: true }),
      node(676, 384, 264, 114, 'Amazon ECS Cluster', ['ServiceNow MID Server tasks', 'Auto-managed containers', 'CloudWatch logs & health'], c2, { strong: true }),
      node(676, 520, 264, 54, 'Container Registry / Host', ['Image pull on deploy'], '#38BDF8'),

      tier(996, 128, 160, 468, 'Target SaaS', '#34D399'),
      node(1012, 344, 128, 164, 'ServiceNow', ['Instance API', 'ECC Queue', 'MID Heartbeat', 'Discovery Jobs'], '#34D399', { strong: true }),

      arrow(id, 'M 182 252 L 182 276', 'primary'),
      arrow(id, 'M 300 324 L 376 244', 'primary', 'plan/apply', 338, 264),
      arrow(id, 'M 300 440 L 376 510', 'secondary'),
      arrow(id, 'M 600 242 L 676 218', 'primary', 'IAM', 638, 212),
      arrow(id, 'M 600 264 L 676 420', 'primary', 'ECS', 638, 356),
      arrow(id, 'M 600 512 L 676 320', 'secondary', 'SSM', 638, 420),
      arrow(id, 'M 808 360 L 808 384', 'muted'),
      arrow(id, 'M 940 440 L 1012 426', 'primary', 'HTTPS', 976, 412),
    ].join(''),
  },

  // 9. ansible-nmcli
  {
    id: 'anm',
    file: 'ansible-nmcli',
    title: 'ansible-nmcli — Control & Host Architecture',
    subtitle: 'Declarative Linux NetworkManager automation via Python Ansible module & D-Bus',
    badge: 'PYTHON · ANSIBLE · NMCLI',
    accent: '#EF4444',
    accent2: '#06B6D4',
    build: (id, c1, c2) => [
      tier(44, 148, 300, 422, 'Ansible Control Node', c1),
      node(68, 206, 252, 102, 'Declarative Playbooks', ['playbook-add.yml', 'playbook-del.yml', 'Desired interface state'], c1, { strong: true }),
      node(68, 336, 252, 92, 'library/nmcli.py', ['GPLv3 Python module', 'Bundled & pushed on run'], c2, { strong: true }),
      node(68, 456, 252, 82, 'Inventory & Roles', ['Target Linux host groups', 'Connection parameter vars'], '#94A3B8'),

      tier(408, 148, 384, 422, 'Managed Linux Host', c2),
      node(434, 206, 332, 104, 'AnsibleModule Execution Engine', ['Parses args & validates schema', 'Idempotent state: present | absent'], c1, { strong: true }),
      node(434, 342, 332, 84, '/usr/bin/nmcli CLI Bridge', ['Creates, modifies & deletes profiles', 'check_mode & diff-safe calls'], c2, { strong: true }),
      node(434, 456, 332, 82, 'NetworkManager Daemon', ['Persistent /etc/sysconfig & keyfiles', 'Managed via D-Bus system bus'], '#34D399'),

      tier(856, 148, 300, 422, 'Linux Kernel & Network', '#34D399'),
      node(880, 206, 252, 142, 'Managed Interfaces', ['Ethernet · Bond · Team', 'Bridge · VLAN · IPv4/IPv6', 'DNS & Static Routes'], '#34D399', { strong: true }),
      node(880, 384, 252, 144, 'Structured JSON Return', ['changed: true | false', 'conn_name · state · msg', 'Stdout back to Ansible'], c1),

      arrow(id, 'M 320 382 L 434 260', 'primary', 'SSH', 378, 300),
      arrow(id, 'M 600 310 L 600 342', 'secondary', 'exec', 600, 326),
      arrow(id, 'M 600 426 L 600 456', 'primary', 'D-Bus', 600, 441),
      arrow(id, 'M 766 496 L 880 286', 'secondary', 'netlink', 822, 376),
      arrow(id, 'M 880 456 L 320 498', 'muted', 'JSON result', 600, 560, true),
    ].join(''),
  },

  // 10. ansible-modules-extras
  {
    id: 'ame',
    file: 'ansible-modules-extras',
    title: 'ansible-modules-extras — Upstream Contribution Flow',
    subtitle: 'May 2015 NetworkManager (nmcli) module PR lifecycle inside Ansible Extras',
    badge: 'PYTHON · UPSTREAM PR · MAY 2015',
    accent: '#F43F5E',
    accent2: '#F59E0B',
    build: (id, c1, c2) => [
      tier(44, 152, 260, 412, 'Origin & Fork', c1),
      node(66, 212, 216, 108, 'alcamie101/ansible-nmcli', ['Standalone prototype', 'Initial nmcli module', 'Playbooks & examples'], c1, { strong: true }),
      node(66, 368, 216, 128, 'NetworkManager Branch', ['3 authored commits', 'May 12–14, 2015', 'Fork of official extras'], c2, { strong: true }),

      tier(348, 152, 418, 412, 'Ansible Extras Module Spec (network/nmcli.py)', c2),
      node(372, 208, 370, 82, 'DOCUMENTATION Block', ['List-formatted YAML descriptions per review', 'Options: conn_name · type · state · ip4/gw4'], c2, { strong: true }),
      node(372, 314, 370, 74, 'EXAMPLES & RETURN Spec', ['Standard Ansible doc-generation metadata'], c1),
      node(372, 412, 370, 114, 'AnsibleModule Runtime', ['Wraps /usr/bin/nmcli commands', 'Python 2.6+ compat · GPLv3 license', 'Idempotent present / absent lifecycle'], '#06B6D4', { strong: true }),

      tier(810, 152, 346, 412, 'Upstream Integration Pipeline', '#34D399'),
      node(834, 210, 298, 86, 'Maintainer Review', ['Addressed bcoca feedback', 'Cleaned YAML list formatting'], c2, { strong: true }),
      node(834, 326, 298, 82, 'Travis CI Validation', ['Module doc & syntax checks'], '#38BDF8'),
      node(834, 438, 298, 92, 'ansible/ansible-modules-extras', ['Official network/* module catalog', 'Shipped with Ansible releases'], '#34D399', { strong: true }),

      arrow(id, 'M 174 320 L 174 368', 'primary', 'upstream', 174, 344),
      arrow(id, 'M 282 432 L 372 252', 'primary', 'PR', 326, 328),
      arrow(id, 'M 557 290 L 557 314', 'muted'),
      arrow(id, 'M 557 388 L 557 412', 'muted'),
      arrow(id, 'M 742 252 L 834 252', 'secondary', 'review', 788, 236),
      arrow(id, 'M 983 296 L 983 326', 'muted'),
      arrow(id, 'M 983 408 L 983 438', 'primary', 'merge', 983, 423),
    ].join(''),
  },

  // 11. alcamie101.github.io
  {
    id: 'aio',
    file: 'alcamie101.github.io',
    title: 'alcamie101.github.io — Automation Architecture',
    subtitle: 'Self-updating zero-dependency GitHub Pages atlas with scheduled sync & SVG generation',
    badge: 'ACTIONS · NODE 22 · PAGES',
    accent: '#38BDF8',
    accent2: '#818CF8',
    build: (id, c1, c2) => [
      tier(44, 134, 240, 456, 'Workflow Triggers', c2),
      node(64, 184, 200, 68, 'push (master)', ['Site code or asset edits'], c1),
      node(64, 274, 200, 68, 'Hourly Schedule', ['cron: 0 * * * *'], c2, { strong: true }),
      node(64, 364, 200, 68, 'workflow_dispatch', ['Manual Actions run'], '#34D399'),
      node(64, 454, 200, 78, 'repository_dispatch', ['event: repo-updated', 'instant cross-repo sync'], '#A855F7'),

      tier(318, 134, 476, 456, 'GitHub Actions · Node 22 Sync Engine', c1),
      node(338, 178, 436, 74, 'GitHub REST API (scripts/sync-repos.mjs)', ['Reads public + optional PORTFOLIO_TOKEN private repos'], c1, { strong: true }),
      node(338, 274, 208, 86, 'Fork & Commit Filter', ['Skips uncontributed forks', 'Ignores bot sync commits'], c2),
      node(566, 274, 208, 86, 'Privacy Sanitizer', ['Strips URLs, SHAs, emails', 'Preserves private cards'], '#F59E0B', { strong: true }),
      node(338, 382, 208, 86, 'SVG Fallback Engine', ['generate-thumbnail.mjs', '16:9 art for new repos'], '#A855F7'),
      node(566, 382, 208, 86, 'Idempotency Gate', ['Diffs data/repos.json', 'Skips no-op commits'], '#34D399'),
      node(338, 490, 436, 72, 'actions/upload-pages-artifact → deploy-pages@v4', ['Stages index, app, assets/ & data/ into _dist'], c1, { strong: true }),

      tier(828, 134, 328, 456, 'GitHub Pages Static Site', '#34D399'),
      node(848, 184, 288, 92, 'alcamie101.github.io CDN', ['Zero-dependency HTML/CSS/JS', 'Dark/Light theme & live filters'], '#34D399', { strong: true }),
      node(848, 300, 288, 82, 'data/repos.json', ['Auto-updated catalog, stats', '& 12-period sparklines'], c1),
      node(848, 404, 288, 152, 'assets/ Media Bundles', ['thumbnails/*.webp (16:9 art)', 'screenshots/<repo>/*.webp', 'architecture/<repo>.svg', 'Full-screen lightbox viewer'], c2),

      arrow(id, 'M 264 218 L 338 214', 'primary'),
      arrow(id, 'M 264 308 L 338 228', 'secondary'),
      arrow(id, 'M 264 398 L 338 238', 'muted'),
      arrow(id, 'M 264 494 L 338 248', 'muted'),
      arrow(id, 'M 442 252 L 442 274', 'primary'),
      arrow(id, 'M 670 252 L 670 274', 'primary'),
      arrow(id, 'M 442 360 L 442 382', 'muted'),
      arrow(id, 'M 670 360 L 670 382', 'secondary'),
      arrow(id, 'M 670 468 L 670 490', 'primary'),
      arrow(id, 'M 774 526 L 848 232', 'primary', 'deploy', 811, 360),
      arrow(id, 'M 992 276 L 992 300', 'muted'),
      arrow(id, 'M 992 382 L 992 404', 'muted'),
    ].join(''),
  },
];

for (const spec of DIAGRAMS) {
  const out = renderDiagram(spec);
  console.log(`Generated ${path.relative(process.cwd(), out)}`);
}
