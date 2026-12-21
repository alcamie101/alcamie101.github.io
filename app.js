const ERA_LABELS = {
  2015: 'Infrastructure & Ansible',
  2024: 'Cloud & Web Apps',
  2026: '3D Graphics, GIS SaaS & AI Studios',
};

const state = {
  data: null,
  tab: 'original',
  visibility: 'all',
  language: 'all',
  search: '',
  sort: 'pushed',
  lastTriggerEl: null,
  lightboxItems: [],
  lightboxIndex: 0,
  lightboxTitle: '',
  lightboxTriggerEl: null,
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function formatShortMonth(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 7);
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function formatRelative(iso) {
  if (!iso) return '—';
  const diffSec = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  const days = Math.floor(diffSec / 86400);
  if (days < 30) return `${days}d ago`;
  return formatShortMonth(iso);
}

function isRecentlyActive(iso) {
  if (!iso) return false;
  return (Date.now() - new Date(iso).getTime()) < 21 * 86400 * 1000;
}

function renderSparklineSvg(series, accent) {
  const vals = Array.isArray(series) && series.length > 0 ? series : new Array(12).fill(0);
  const max = Math.max(1, ...vals);
  const w = 240;
  const h = 28;
  const pad = 2;
  const pts = vals.map((v, i) => {
    const x = pad + (i / Math.max(1, vals.length - 1)) * (w - pad * 2);
    const y = h - pad - (v / max) * (h - pad * 2 - 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const area = `M ${pad},${h} L ${pts.join(' L ')} L ${w - pad},${h} Z`;
  const safeAccent = /^#[0-9a-fA-F]{6}$/.test(accent || '') ? accent : '#38BDF8';
  return `
    <svg class="sparkline" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      <path d="${area}" fill="${safeAccent}" fill-opacity="0.18"></path>
      <polyline points="${pts.join(' ')}" fill="none" stroke="${safeAccent}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></polyline>
    </svg>`;
}

function renderActivityBarsSvg(series, accent) {
  const vals = Array.isArray(series) && series.length > 0 ? series : new Array(12).fill(0);
  const max = Math.max(1, ...vals);
  const safeAccent = /^#[0-9a-fA-F]{6}$/.test(accent || '') ? accent : '#38BDF8';
  const w = 680;
  const h = 68;
  const slot = w / vals.length;
  const barW = slot * 0.62;
  const bars = vals
    .map((v, i) => {
      const bh = v === 0 ? 3 : Math.max(6, (v / max) * (h - 6));
      const x = i * slot + (slot - barW) / 2;
      const y = h - bh;
      const opacity = v === 0 ? 0.2 : 0.45 + (v / max) * 0.55;
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="4" fill="${safeAccent}" fill-opacity="${opacity.toFixed(2)}"><title>Period ${i + 1}: ${v} commit${v === 1 ? '' : 's'}</title></rect>`;
    })
    .join('');
  return `<svg class="activity-bars" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Commit activity distribution">${bars}</svg>`;
}

function renderLangBar(languages) {
  const list = Array.isArray(languages) ? languages : [];
  if (list.length === 0) return '';
  const segs = list
    .map((l) => `<span style="width:${Math.max(2, l.percent)}%;background:${escapeHtml(l.color || '#94A3B8')}" title="${escapeHtml(l.name)} ${l.percent}%"></span>`)
    .join('');
  const legend = list
    .slice(0, 4)
    .map(
      (l) => `<span class="lang-legend-item"><span class="lang-dot" style="background:${escapeHtml(l.color || '#94A3B8')}"></span>${escapeHtml(l.name)} <span>${l.percent}%</span></span>`
    )
    .join('');
  return `<div class="lang-block"><div class="lang-bar">${segs}</div><div class="lang-legend">${legend}</div></div>`;
}

function renderHeroAndMeta(data) {
  const { profile, stats, syncedAt, syncCapabilities } = data;
  if (profile?.avatarUrl) {
    document.getElementById('nav-avatar').src = profile.avatarUrl;
  }
  if (profile?.htmlUrl) {
    document.getElementById('nav-github-link').href = profile.htmlUrl;
  }
  if (profile?.login) {
    document.getElementById('hero-handle').textContent = `@${profile.login}`;
  }
  if (profile?.name) {
    document.getElementById('hero-title').innerHTML = `${escapeHtml(profile.name)}’s <span class="gradient-text">Project Atlas</span>`;
  }

  const spanText = `${stats.activeSinceYear}–${stats.latestYear}`;
  document.getElementById('hero-span').textContent = spanText;
  document.getElementById('kpi-total').textContent = stats.totalRepos;
  document.getElementById('kpi-total-sub').textContent = `${stats.publicRepos} public · ${stats.privateRepos} private`;
  document.getElementById('kpi-original').textContent = stats.originalRepos;
  const totalCommits = stats.totalCommits ?? stats.totalOriginalCommits ?? 0;
  document.getElementById('kpi-commits').textContent = `${totalCommits.toLocaleString()}+`;
  document.getElementById('kpi-forks').textContent = stats.forkRepos;
  document.getElementById('kpi-span').textContent = spanText;
  document.getElementById('kpi-span-sub').textContent = `${stats.latestYear - stats.activeSinceYear + 1} years on GitHub`;

  document.getElementById('tab-count-original').textContent = stats.originalRepos;
  document.getElementById('tab-count-forks').textContent = stats.forkRepos;
  document.getElementById('tab-count-all').textContent = stats.totalRepos;
  const forksTabBtn = document.getElementById('tab-btn-forks');
  if (forksTabBtn) forksTabBtn.hidden = stats.forkRepos === 0;

  const rel = formatRelative(syncedAt);
  document.getElementById('sync-pill-text').textContent = `Synced ${rel}`;
  document.getElementById('hero-meta').textContent = `Last synced ${formatDate(syncedAt)} · auto-updates hourly`;
  document.getElementById('footer-synced').textContent = syncedAt ? new Date(syncedAt).toUTCString() : '—';
  document.getElementById('footer-mode').textContent = syncCapabilities?.privateAutoSync
    ? 'Full auto-sync (public + private)'
    : 'Public auto-sync (private showcase preserved)';
}

function renderEraTimeline(repos) {
  const strip = document.getElementById('era-strip');
  const groups = new Map();

  for (const r of repos) {
    const yearStr = (r.isFork ? r.createdAt : (r.firstCommitDate || r.createdAt || '')).slice(0, 4);
    const year = Number(yearStr) || 2026;
    if (!groups.has(year)) groups.set(year, []);
    groups.get(year).push(r);
  }

  const sortedYears = Array.from(groups.keys()).sort((a, b) => a - b);
  strip.innerHTML = sortedYears
    .map((year) => {
      const items = groups.get(year).sort((a, b) => Number(a.isFork) - Number(b.isFork));
      const label = ERA_LABELS[year] || `New Projects (${year})`;
      const pills = items
        .map(
          (r) => `<button type="button" class="era-pill" data-open-repo="${escapeHtml(r.name)}" title="${escapeHtml(r.tagline)}">
            <span class="era-dot" style="background:${escapeHtml(r.accentColor || '#38BDF8')}"></span>
            <span>${escapeHtml(r.displayName)}</span>
          </button>`
        )
        .join('');
      return `<article class="era-card" role="listitem">
        <div class="era-top">
          <span class="era-year">${year}</span>
          <span class="era-count">${items.length} repo${items.length === 1 ? '' : 's'}</span>
        </div>
        <h3 class="era-title">${escapeHtml(label)}</h3>
        <div class="era-pills">${pills}</div>
      </article>`;
    })
    .join('');
}

function renderLanguageFilters(repos) {
  const counts = new Map();
  const colors = new Map();
  for (const r of repos) {
    const seen = new Set();
    if (r.primaryLanguage) {
      seen.add(r.primaryLanguage);
      const match = (r.languages || []).find((l) => l.name === r.primaryLanguage);
      if (match?.color) colors.set(r.primaryLanguage, match.color);
    }
    for (const l of r.languages || []) {
      if (l?.name && Number(l.percent) >= 5) {
        seen.add(l.name);
        if (l.color) colors.set(l.name, l.color);
      }
    }
    for (const lang of seen) {
      counts.set(lang, (counts.get(lang) || 0) + 1);
    }
  }

  const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const container = document.getElementById('language-filters');
  const allBtn = `<button type="button" class="lang-chip ${state.language === 'all' ? 'is-active' : ''}" data-lang="all">All Languages</button>`;
  const buttons = sorted
    .map(
      ([lang, count]) => `<button type="button" class="lang-chip ${state.language === lang ? 'is-active' : ''}" data-lang="${escapeHtml(lang)}">
        <span class="lang-dot" style="background:${escapeHtml(colors.get(lang) || '#94A3B8')}"></span>
        <span>${escapeHtml(lang)}</span>
        <span class="tab-count">${count}</span>
      </button>`
    )
    .join('');
  container.innerHTML = allBtn + buttons;
}

function getFilteredRepos() {
  if (!state.data) return [];
  const q = state.search.trim().toLowerCase();

  let list = state.data.repos.filter((r) => {
    if (state.tab === 'original' && r.isFork) return false;
    if (state.tab === 'forks' && !r.isFork) return false;
    if (state.visibility === 'public' && r.isPrivate) return false;
    if (state.visibility === 'private' && !r.isPrivate) return false;
    if (state.language !== 'all') {
      const matchesLang =
        r.primaryLanguage === state.language ||
        (r.languages || []).some((l) => l.name === state.language && Number(l.percent) >= 5);
      if (!matchesLang) return false;
    }
    if (q) {
      const haystack = [
        r.name,
        r.displayName,
        r.category,
        r.tagline,
        r.summary,
        r.historyNote,
        r.parentFullName,
        ...(r.highlights || []),
        ...(r.languages || []).map((l) => l.name),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  list = list.slice().sort((a, b) => {
    if (state.sort === 'commits') {
      return (b.totalCommits || 0) - (a.totalCommits || 0);
    }
    if (state.sort === 'created-desc') {
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    }
    if (state.sort === 'created-asc') {
      return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
    }
    if (state.sort === 'name') {
      return a.displayName.localeCompare(b.displayName);
    }
    // default: recently active
    return new Date(b.pushedAt || b.lastCommitDate || 0) - new Date(a.pushedAt || a.lastCommitDate || 0);
  });

  return list;
}

function renderCards() {
  const grid = document.getElementById('repo-grid');
  const repos = getFilteredRepos();
  const countEl = document.getElementById('results-count');
  countEl.textContent = `Showing ${repos.length} ${repos.length === 1 ? 'repository' : 'repositories'}`;

  if (repos.length === 0) {
    grid.innerHTML = `<div class="empty-state">No repositories match the current filters. Try clearing your search or switching tabs.</div>`;
    return;
  }

  grid.innerHTML = repos
    .map((r) => {
      const accent = r.accentColor || '#38BDF8';
      const active = isRecentlyActive(r.lastCommitDate || r.pushedAt);
      const visBadge = r.isPrivate
        ? `<span class="badge badge-private">Private Showcase</span>`
        : r.isFork
          ? `<span class="badge badge-fork">Contributed Fork</span>`
          : `<span class="badge badge-public">Public</span>`;

      const startShort = formatShortMonth(r.firstCommitDate || r.createdAt);
      const endShort = formatShortMonth(r.lastCommitDate || r.pushedAt);
      const dateRange = startShort === endShort ? startShort : `${startShort} → ${endShort}`;

      const commitLabel = `${r.totalCommits ?? '—'} commit${r.totalCommits === 1 ? '' : 's'}`;

      const latestMilestone = r.milestones?.[0]?.message || r.historyNote || 'No recent milestone recorded.';

      const slugParts = [`<span>${escapeHtml(r.name)}</span>`];
      if (r.isFork && r.contributionBranch) {
        const branchLabel = `branch: ${escapeHtml(r.contributionBranch)}`;
        slugParts.push(
          r.contributionBranchUrl
            ? `<a class="upstream-link" href="${escapeHtml(r.contributionBranchUrl)}" target="_blank" rel="noopener noreferrer">${branchLabel}</a>`
            : `<span>${branchLabel}</span>`
        );
      }
      if (r.isFork && r.parentFullName) {
        slugParts.push(
          `<a class="upstream-link" href="${escapeHtml(r.parentUrl || '#')}" target="_blank" rel="noopener noreferrer">upstream: ${escapeHtml(r.parentFullName)}</a>`
        );
      }
      if (!r.isFork && r.stars > 0) slugParts.push(`★ ${r.stars}`);
      if (!r.isFork && r.forks > 0) slugParts.push(`⑂ ${r.forks}`);
      const slugLine = slugParts.join(' · ');

      const footerRight = r.isPrivate
        ? `<span class="private-label" title="Private repository — high-level showcase only">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
            Private Showcase
          </span>`
        : `<a class="card-link" href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>`;

      return `<article class="repo-card" style="--card-accent:${escapeHtml(accent)}">
        <div class="card-media" data-open-repo="${escapeHtml(r.name)}" role="button" tabindex="0" aria-label="View history for ${escapeHtml(r.displayName)}">
          <img src="${escapeHtml(r.thumbnail)}" alt="${escapeHtml(r.displayName)} illustration" loading="lazy" decoding="async" />
          <div class="card-media-badges">
            <span class="badge">${escapeHtml(r.category)}</span>
            ${visBadge}
          </div>
        </div>

        <div class="card-body">
          <div class="card-head">
            <div class="card-title-row">
              <h3 class="card-title">${escapeHtml(r.displayName)}</h3>
              ${active ? `<span class="active-pulse" title="Active in the last 3 weeks"></span>` : ''}
            </div>
            <div class="card-slug">${slugLine}</div>
          </div>

          <p class="card-summary">${escapeHtml(r.summary)}</p>

          <div class="card-highlights">
            ${(r.highlights || []).slice(0, 4).map((h) => `<span class="pill">${escapeHtml(h)}</span>`).join('')}
          </div>

          ${renderLangBar(r.languages)}

          <div class="history-panel">
            <div class="history-panel-top">
              <span class="history-dates">${escapeHtml(dateRange)}</span>
              <span class="history-commits">${escapeHtml(commitLabel)}</span>
            </div>
            ${renderSparklineSvg(r.activitySeries, accent)}
            <div class="history-latest" title="${escapeHtml(latestMilestone)}">${escapeHtml(latestMilestone)}</div>
          </div>
        </div>

        <div class="card-footer">
          <button type="button" class="btn-history" data-open-repo="${escapeHtml(r.name)}">View History</button>
          ${footerRight}
        </div>
      </article>`;
    })
    .join('');
}

function openHistoryModal(repoName, triggerEl) {
  if (!state.data) return;
  const r = state.data.repos.find((item) => item.name === repoName);
  if (!r) return;
  state.lastTriggerEl = triggerEl || document.activeElement;

  const modal = document.getElementById('history-modal');
  const body = document.getElementById('modal-body');

  const visBadge = r.isPrivate
    ? `<span class="badge badge-private">Private Showcase</span>`
    : r.isFork
      ? `<span class="badge badge-fork">Contributed Fork</span>`
      : `<span class="badge badge-public">Public Repository</span>`;

  const milestonesHtml = (r.milestones || []).length > 0
    ? r.milestones
        .map(
          (m) => `<li class="milestone-item">
            <div class="milestone-top">
              <span class="milestone-date">${escapeHtml(m.date || '—')}</span>
              <span class="type-pill" data-type="${escapeHtml(m.type || 'update')}">${escapeHtml(m.type || 'update')}</span>
              ${!r.isPrivate && m.url && m.sha ? `<a class="milestone-sha" href="${escapeHtml(m.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(m.sha)} ↗</a>` : ''}
            </div>
            <div class="milestone-msg">${escapeHtml(m.message)}</div>
          </li>`
        )
        .join('')
    : `<li class="milestone-item"><div class="milestone-msg">No commit milestones recorded yet.</div></li>`;

  const actionsHtml = r.isPrivate
    ? `<span class="private-label">Private repository — source code and commit links intentionally omitted.</span>`
    : `<div style="display:flex;gap:0.6rem;flex-wrap:wrap;">
        <a class="btn-primary" href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">Open on GitHub ↗</a>
        ${r.relatedLink?.url ? `<a class="btn-history" style="text-decoration:none;display:inline-flex;align-items:center;" href="${escapeHtml(r.relatedLink.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.relatedLink.label)} ↗</a>` : ''}
        ${r.contributionBranchUrl ? `<a class="btn-history" style="text-decoration:none;display:inline-flex;align-items:center;" href="${escapeHtml(r.contributionBranchUrl)}" target="_blank" rel="noopener noreferrer">Contributed Branch ↗</a>` : ''}
        ${r.homepage ? `<a class="btn-history" style="text-decoration:none;display:inline-flex;align-items:center;" href="${escapeHtml(r.homepage)}" target="_blank" rel="noopener noreferrer">Homepage ↗</a>` : ''}
        ${r.isFork && r.parentUrl ? `<a class="btn-history" style="text-decoration:none;display:inline-flex;align-items:center;" href="${escapeHtml(r.parentUrl)}" target="_blank" rel="noopener noreferrer">Upstream (${escapeHtml(r.parentFullName)}) ↗</a>` : ''}
      </div>`;

  body.innerHTML = `
    <div class="modal-banner">
      <img src="${escapeHtml(r.thumbnail)}" alt="${escapeHtml(r.displayName)} banner" />
      <div class="modal-banner-badges">
        <span class="badge">${escapeHtml(r.category)}</span>
        ${visBadge}
      </div>
    </div>
    <div class="modal-content">
      <div>
        <h2 id="modal-title" class="modal-title">${escapeHtml(r.displayName)}</h2>
        <p class="modal-tagline">${escapeHtml(r.tagline)}</p>
      </div>

      <p class="modal-summary">${escapeHtml(r.summary)}</p>

      <p class="modal-history-note">${escapeHtml(r.historyNote)}</p>

      <div class="card-highlights">
        ${(r.highlights || []).map((h) => `<span class="pill">${escapeHtml(h)}</span>`).join('')}
      </div>

      <div class="modal-meta-grid">
        <div class="meta-tile">
          <span class="meta-tile-label">Started</span>
          <span class="meta-tile-value">${escapeHtml(formatDate(r.firstCommitDate || r.createdAt))}</span>
        </div>
        <div class="meta-tile">
          <span class="meta-tile-label">${r.isFork ? 'Last Contribution' : 'Last Activity'}</span>
          <span class="meta-tile-value">${escapeHtml(formatDate(r.lastCommitDate || r.pushedAt))}</span>
        </div>
        <div class="meta-tile">
          <span class="meta-tile-label">${r.isFork ? 'Authored Commits' : 'Commits'}</span>
          <span class="meta-tile-value">${escapeHtml(r.totalCommits ?? '—')}</span>
        </div>
        <div class="meta-tile">
          <span class="meta-tile-label">${r.isFork ? 'Branch' : 'Visibility'}</span>
          <span class="meta-tile-value">${escapeHtml(r.isFork ? (r.contributionBranch || r.defaultBranch || 'main') : (r.isPrivate ? 'Private' : `★ ${r.stars} · ⑂ ${r.forks}`))}</span>
        </div>
      </div>

      ${Array.isArray(r.screenshots) && r.screenshots.length > 0 ? `
      <div>
        <h3 class="modal-section-title">
          <span>Application Screenshots</span>
          <span class="modal-chart-sub">${r.screenshots.length} views · click to zoom</span>
        </h3>
        <div class="screenshot-grid">
          ${r.screenshots
            .map(
              (s, idx) => `<button type="button" class="screenshot-card" data-lightbox-repo="${escapeHtml(r.name)}" data-lightbox-kind="screenshots" data-lightbox-idx="${idx}" aria-label="Expand screenshot: ${escapeHtml(s.caption)}">
                <div class="screenshot-thumb-wrap">
                  <img src="${escapeHtml(s.src)}" alt="${escapeHtml(s.caption)}" loading="lazy" decoding="async" />
                  <span class="screenshot-expand" aria-hidden="true">Expand ⤢</span>
                </div>
                <span class="screenshot-caption">${escapeHtml(s.caption)}</span>
              </button>`
            )
            .join('')}
        </div>
      </div>` : ''}

      ${r.architectureDiagram?.src ? `
      <div>
        <h3 class="modal-section-title">
          <span>Software &amp; Infrastructure Architecture</span>
          <span class="modal-chart-sub">16:9 vector blueprint</span>
        </h3>
        <div class="arch-card">
          <div class="arch-head">
            <span class="arch-head-title">${escapeHtml(r.architectureDiagram.title)}</span>
            <button type="button" class="arch-expand-btn" data-lightbox-repo="${escapeHtml(r.name)}" data-lightbox-kind="architecture" data-lightbox-idx="0">Expand ⤢</button>
          </div>
          <button type="button" class="arch-frame" data-lightbox-repo="${escapeHtml(r.name)}" data-lightbox-kind="architecture" data-lightbox-idx="0" aria-label="Expand architecture diagram for ${escapeHtml(r.displayName)}">
            <img src="${escapeHtml(r.architectureDiagram.src)}" alt="${escapeHtml(r.architectureDiagram.title)}" loading="lazy" decoding="async" />
          </button>
          <p class="arch-caption">${escapeHtml(r.architectureDiagram.caption)}</p>
        </div>
      </div>` : ''}

      <div>
        <h3 class="modal-section-title">Language Breakdown</h3>
        ${renderLangBar(r.languages)}
      </div>

      <div>
        <h3 class="modal-section-title">
          <span>Commit Activity</span>
          <span class="modal-chart-sub">${escapeHtml(r.activityWindowLabel || '12 periods')}</span>
        </h3>
        ${renderActivityBarsSvg(r.activitySeries, r.accentColor)}
      </div>

      <div>
        <h3 class="modal-section-title">Milestone History</h3>
        <ol class="milestone-list">${milestonesHtml}</ol>
      </div>

      <div class="modal-actions">${actionsHtml}</div>
    </div>
  `;

  if (typeof modal.showModal === 'function') {
    modal.showModal();
  } else {
    modal.setAttribute('open', '');
  }
}

function closeHistoryModal() {
  const modal = document.getElementById('history-modal');
  if (typeof modal.close === 'function') {
    modal.close();
  } else {
    modal.removeAttribute('open');
  }
  if (state.lastTriggerEl && typeof state.lastTriggerEl.focus === 'function') {
    state.lastTriggerEl.focus();
  }
}

function renderLightbox() {
  const items = state.lightboxItems;
  if (!items.length) return;
  const idx = ((state.lightboxIndex % items.length) + items.length) % items.length;
  state.lightboxIndex = idx;
  const item = items[idx];

  document.getElementById('lightbox-counter').textContent = `${idx + 1} / ${items.length}`;
  document.getElementById('lightbox-title').textContent = state.lightboxTitle;
  const img = document.getElementById('lightbox-img');
  img.src = item.src;
  img.alt = item.caption || state.lightboxTitle;
  document.getElementById('lightbox-caption').textContent = item.caption || '';

  const showNav = items.length > 1;
  document.getElementById('lightbox-prev').hidden = !showNav;
  document.getElementById('lightbox-next').hidden = !showNav;
}

function openLightbox(repoName, kind, startIdx, triggerEl) {
  if (!state.data) return;
  const r = state.data.repos.find((item) => item.name === repoName);
  if (!r) return;

  if (kind === 'architecture' && r.architectureDiagram?.src) {
    state.lightboxItems = [
      {
        src: r.architectureDiagram.src,
        caption: `${r.architectureDiagram.title} — ${r.architectureDiagram.caption}`,
      },
    ];
    state.lightboxTitle = `${r.displayName} · Architecture`;
  } else if (kind === 'screenshots' && Array.isArray(r.screenshots) && r.screenshots.length > 0) {
    state.lightboxItems = r.screenshots;
    state.lightboxTitle = `${r.displayName} · Screenshots`;
  } else {
    return;
  }

  state.lightboxIndex = Number(startIdx) || 0;
  state.lightboxTriggerEl = triggerEl || document.activeElement;
  renderLightbox();

  const lb = document.getElementById('lightbox-modal');
  if (typeof lb.showModal === 'function') {
    lb.showModal();
  } else {
    lb.setAttribute('open', '');
  }
}

function closeLightbox() {
  const lb = document.getElementById('lightbox-modal');
  if (lb.open && typeof lb.close === 'function') {
    lb.close();
  } else {
    lb.removeAttribute('open');
  }
  if (state.lightboxTriggerEl && typeof state.lightboxTriggerEl.focus === 'function') {
    state.lightboxTriggerEl.focus();
  }
}

function bindEvents() {
  // Theme toggle
  document.getElementById('theme-toggle').addEventListener('click', () => {
    const html = document.documentElement;
    const next = html.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    html.setAttribute('data-theme', next);
    try {
      localStorage.setItem('atlas-theme', next);
    } catch {}
  });

  // Tabs
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.tab = btn.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderCards();
    });
  });

  // Visibility chips
  document.querySelectorAll('.visibility-chips .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      state.visibility = chip.dataset.vis;
      document.querySelectorAll('.visibility-chips .chip').forEach((c) => c.classList.toggle('is-active', c === chip));
      renderCards();
    });
  });

  // Language chips (delegated)
  document.getElementById('language-filters').addEventListener('click', (e) => {
    const btn = e.target.closest('.lang-chip');
    if (!btn) return;
    state.language = btn.dataset.lang;
    renderLanguageFilters(state.data.repos);
    renderCards();
  });

  // Search
  document.getElementById('search-input').addEventListener('input', (e) => {
    state.search = e.target.value;
    renderCards();
  });

  // Sort
  document.getElementById('sort-select').addEventListener('change', (e) => {
    state.sort = e.target.value;
    renderCards();
  });

  // Delegated open lightbox inside history modal
  document.body.addEventListener('click', (e) => {
    const lbTrigger = e.target.closest('[data-lightbox-repo]');
    if (!lbTrigger) return;
    openLightbox(
      lbTrigger.dataset.lightboxRepo,
      lbTrigger.dataset.lightboxKind,
      lbTrigger.dataset.lightboxIdx,
      lbTrigger
    );
  });

  // Delegated open history modal
  document.body.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-open-repo]');
    if (!trigger) return;
    openHistoryModal(trigger.dataset.openRepo, trigger);
  });

  document.body.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.card-media[data-open-repo]')) {
      e.preventDefault();
      openHistoryModal(e.target.dataset.openRepo, e.target);
    }
  });

  // Modal close
  document.getElementById('modal-close').addEventListener('click', closeHistoryModal);
  const modal = document.getElementById('history-modal');
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeHistoryModal();
  });
  modal.addEventListener('cancel', () => {
    if (state.lastTriggerEl && typeof state.lastTriggerEl.focus === 'function') {
      state.lastTriggerEl.focus();
    }
  });

  // Lightbox controls & keyboard navigation
  const lb = document.getElementById('lightbox-modal');
  document.getElementById('lightbox-close').addEventListener('click', closeLightbox);
  document.getElementById('lightbox-prev').addEventListener('click', () => {
    state.lightboxIndex -= 1;
    renderLightbox();
  });
  document.getElementById('lightbox-next').addEventListener('click', () => {
    state.lightboxIndex += 1;
    renderLightbox();
  });
  lb.addEventListener('click', (e) => {
    if (e.target === lb) closeLightbox();
  });
  lb.addEventListener('cancel', (e) => {
    e.stopPropagation();
    if (state.lightboxTriggerEl && typeof state.lightboxTriggerEl.focus === 'function') {
      state.lightboxTriggerEl.focus();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (!lb.open) return;
    if (e.key === 'ArrowLeft' && state.lightboxItems.length > 1) {
      e.preventDefault();
      state.lightboxIndex -= 1;
      renderLightbox();
    } else if (e.key === 'ArrowRight' && state.lightboxItems.length > 1) {
      e.preventDefault();
      state.lightboxIndex += 1;
      renderLightbox();
    }
  });
}

async function init() {
  bindEvents();
  try {
    const res = await fetch('data/repos.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    state.data = data;
    renderHeroAndMeta(data);
    renderEraTimeline(data.repos);
    renderLanguageFilters(data.repos);
    renderCards();
  } catch (err) {
    document.getElementById('repo-grid').innerHTML = `<div class="empty-state">Unable to load repository catalog (${escapeHtml(err.message)}).</div>`;
    document.getElementById('sync-pill-text').textContent = 'Sync unavailable';
  }
}

init();
