import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateSvgThumbnail } from './generate-thumbnail.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const OVERRIDES_PATH = path.join(DATA_DIR, 'overrides.json');
const OUTPUT_PATH = path.join(DATA_DIR, 'repos.json');
const THUMB_DIR = path.join(ROOT, 'assets', 'thumbnails');

const OWNER = 'alcamie101';
const SELF_REPO = 'alcamie101.github.io';
const PUBLIC_ONLY_FLAG = process.argv.includes('--public-only');
const TOKEN = PUBLIC_ONLY_FLAG ? '' : (process.env.PORTFOLIO_TOKEN || process.env.GITHUB_TOKEN || '');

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
  Batchfile: '#c1f12e',
  Roff: '#ecdebe',
  Perl: '#0298c3',
  CartoCSS: '#a5c0c0',
  Assembly: '#6e4c13',
  'Objective-C': '#438eff',
  'Objective-C++': '#6866fb',
  'Go Template': '#00add8',
  Solidity: '#aa6746',
};

const CATEGORY_ACCENTS = [
  [/ai|agent|skill|mcp|llm/, 'AI Agents & Skills', '#0EA5E9'],
  [/3d|webgpu|webgl|shader|sdf|astro|space|sim/, '3D Graphics & Sim', '#A855F7'],
  [/gis|map|forest|geo|timber/, 'GIS & Forestry SaaS', '#22C55E'],
  [/game|war|squad|alliance/, 'Game Tooling & Analytics', '#EAB308'],
  [/design|brand|icon|css|style|ui/, 'Brand & Design System', '#F97316'],
  [/aws|ecs|terraform|docker|infra|ansible|devops|cloud/, 'Cloud & DevOps', '#FB923C'],
  [/saas|studio|platform|app|web/, 'Web & SaaS App', '#34D399'],
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function buildHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'alcamie101-portfolio-sync',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (TOKEN) {
    headers.Authorization = `Bearer ${TOKEN}`;
  }
  return headers;
}

async function ghRequest(apiPath) {
  const url = apiPath.startsWith('http') ? apiPath : `https://api.github.com${apiPath}`;
  const res = await fetch(url, { headers: buildHeaders() });
  if (!res.ok) {
    return { ok: false, status: res.status, data: null, headers: res.headers };
  }
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { ok: true, status: res.status, data, headers: res.headers };
}

async function fetchPaginated(apiPath, maxPages = 5) {
  const results = [];
  let url = apiPath;
  let pages = 0;
  while (url && pages < maxPages) {
    const res = await ghRequest(url);
    if (!res.ok || !Array.isArray(res.data)) break;
    results.push(...res.data);
    const link = res.headers.get('link') || '';
    const nextMatch = link.match(/<([^>]+)>;\s*rel="next"/);
    url = nextMatch ? nextMatch[1] : null;
    pages += 1;
  }
  return results;
}

function parseLastPage(linkHeader) {
  if (!linkHeader) return null;
  const m = linkHeader.match(/page=(\d+)>;\s*rel="last"/);
  return m ? Number(m[1]) : null;
}

function isBotSyncCommit(commitObj) {
  const authorName = commitObj?.commit?.author?.name || commitObj?.author?.login || '';
  const message = commitObj?.commit?.message || '';
  return authorName === 'github-actions[bot]' || message.trim().startsWith('chore(sync):');
}

function classifyCommit(message) {
  const firstLine = (message || '').split('\n')[0].trim();
  if (/^merge pull request/i.test(firstLine)) return 'merge';
  if (/^initial commit/i.test(firstLine) || /\bbootstrap\b/i.test(firstLine)) return 'init';
  if (/^(feat|feature)(\(|:|\s)/i.test(firstLine)) return 'feat';
  if (/^(fix|bugfix|hotfix)(\(|:|\s)/i.test(firstLine)) return 'fix';
  if (/^(refactor|perf|style)(\(|:|\s)/i.test(firstLine)) return 'refactor';
  if (/^(docs?|readme)(\(|:|\s)/i.test(firstLine)) return 'docs';
  if (/^(release|chore\(release\)|v\d+\.\d+)/i.test(firstLine)) return 'release';
  return 'update';
}

function sanitizeText(raw, isPrivate = false, maxLen = 120) {
  let s = String(raw || '').split('\n')[0].trim();
  // Remove URLs
  s = s.replace(/https?:\/\/\S+/gi, '').replace(/\b\w+\.localhost(:\d+)?\S*/gi, '');
  // Remove email addresses and phone numbers
  s = s.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '');
  s = s.replace(/\(?\b\d{3}\)?[-.\s]?\d{3}[-.\s]\d{4}\b/g, '');
  // Remove backticks
  s = s.replace(/`/g, '');
  if (isPrivate) {
    // Strip PR references, branch paths, ALL_CAPS env vars, and local paths
    s = s.replace(/\bfrom\s+[\w.-]+\/[\w./-]+/gi, '');
    s = s.replace(/Merge pull request #\d+/gi, 'Merged feature update');
    s = s.replace(/\s*\(#\d+\)/g, '');
    s = s.replace(/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/g, 'config');
    s = s.replace(/\b(?:src|apps|crates|backend-go|scripts)\/[\w./-]+/g, '');
    s = s.replace(/\b[0-9a-f]{7,40}\b/g, '');
    s = s.replace(/\/\s*\/\s*yr/gi, 'discounted tier');
  }
  s = s.replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').trim();
  s = s.replace(/^[-–—:,\s]+|[-–—:,\s]+$/g, '').trim();
  if (s.length > maxLen) {
    s = s.slice(0, maxLen - 1).replace(/\s+\S*$/, '') + '…';
  }
  return s;
}

function cleanReadmeSummary(markdown) {
  if (!markdown) return '';
  const withoutCode = markdown.replace(/```[\s\S]*?```/g, ' ');
  const lines = withoutCode
    .split('\n')
    .map((ln) => ln.trim())
    .filter((ln) => {
      if (!ln) return false;
      if (/^[#>*|!-]/.test(ln)) return false;
      if (/^<[^>]+>/.test(ln)) return false;
      if (/\[!\[/.test(ln) || /!\[/.test(ln)) return false;
      if (/localhost|127\.0\.0\.1|http:\/\/|https:\/\//i.test(ln) && ln.length < 100) return false;
      return ln.length >= 28;
    });
  if (lines.length === 0) return '';
  const cleaned = lines
    .slice(0, 2)
    .join(' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length <= 220) return cleaned;
  return cleaned.slice(0, 217).replace(/\s+\S*$/, '') + '…';
}

function inferMeta(repo, languages) {
  const haystack = `${repo.name} ${repo.description || ''} ${(repo.topics || []).join(' ')}`.toLowerCase();
  for (const [re, category, accentColor] of CATEGORY_ACCENTS) {
    if (re.test(haystack)) {
      return { category, accentColor };
    }
  }
  const primary = languages[0]?.name || repo.language || '';
  const fallbackColor = LANG_COLORS[primary] || '#38BDF8';
  return { category: repo.fork ? 'Open Source Fork' : 'Software Project', accentColor: fallbackColor };
}

function formatMonthYear(iso) {
  if (!iso) return 'Unknown';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Unknown';
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

function buildActivitySeries(commits, firstIso, lastIso) {
  const dates = commits
    .map((c) => new Date(c?.commit?.author?.date || c?.commit?.committer?.date || ''))
    .filter((d) => !Number.isNaN(d.getTime()))
    .sort((a, b) => a - b);

  const buckets = new Array(12).fill(0);
  if (dates.length === 0) {
    return { activitySeries: buckets, activityWindowLabel: 'No recent activity' };
  }

  const now = new Date();
  const oneYearAgo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
  const latest = dates[dates.length - 1];

  // If latest commit is within last 12 months AND earliest span >= 30 days, show rolling 12 months
  const spanDays = (latest - dates[0]) / 86400000;
  if (latest >= oneYearAgo && spanDays > 45) {
    for (const d of dates) {
      if (d < oneYearAgo) continue;
      const monthDiff = (d.getUTCFullYear() - oneYearAgo.getUTCFullYear()) * 12 + (d.getUTCMonth() - oneYearAgo.getUTCMonth());
      if (monthDiff >= 0 && monthDiff < 12) {
        buckets[monthDiff] += 1;
      }
    }
    return { activitySeries: buckets, activityWindowLabel: 'Last 12 months' };
  }

  // Otherwise bucket across the repository's active commit window
  const start = firstIso ? new Date(firstIso) : dates[0];
  const end = lastIso ? new Date(lastIso) : latest;
  const startMs = Math.min(start.getTime(), dates[0].getTime());
  const endMs = Math.max(end.getTime(), latest.getTime());
  const range = Math.max(1, endMs - startMs);

  for (const d of dates) {
    const t = (d.getTime() - startMs) / range;
    const idx = Math.min(11, Math.max(0, Math.floor(t * 12)));
    buckets[idx] += 1;
  }

  const label = start.getUTCFullYear() === end.getUTCFullYear()
    ? `${MONTHS[start.getUTCMonth()]}–${MONTHS[end.getUTCMonth()]} ${end.getUTCFullYear()}`
    : `${start.getUTCFullYear()}–${end.getUTCFullYear()}`;
  return { activitySeries: buckets, activityWindowLabel: label };
}

function buildPrivateMilestones(commits, earliestCommit, totalCommits) {
  const byMonth = new Map();
  for (const c of commits) {
    const iso = c?.commit?.author?.date || c?.commit?.committer?.date || '';
    const date = iso ? iso.slice(0, 10) : '';
    const monthKey = date ? date.slice(0, 7) : '';
    if (!monthKey) continue;
    if (!byMonth.has(monthKey)) {
      byMonth.set(monthKey, { count: 0, latestDate: date });
    }
    const bucket = byMonth.get(monthKey);
    bucket.count += 1;
    if (date > bucket.latestDate) bucket.latestDate = date;
  }

  const months = Array.from(byMonth.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  const list = [];

  for (const [monthKey, info] of months.slice(0, 5)) {
    const isTotalMatch = months.length === 1 && typeof totalCommits === 'number' && totalCommits > info.count;
    const shownCount = isTotalMatch ? totalCommits : info.count;
    const label = shownCount === 1 ? '1 commit' : `${shownCount} commits`;
    list.push({
      date: info.latestDate,
      type: 'update',
      message: `Active development (${monthKey}) — ${label}`,
      sha: null,
      url: null,
    });
  }

  const initIso = earliestCommit?.commit?.author?.date || earliestCommit?.commit?.committer?.date || '';
  const initDate = initIso ? initIso.slice(0, 10) : '';
  if (initDate) {
    list.push({
      date: initDate,
      type: 'init',
      message: 'Initial repository foundation',
      sha: null,
      url: null,
    });
  }

  return list.slice(0, 6);
}

function buildMilestones(commits, earliestCommit, isPrivate, totalCommits = null) {
  if (isPrivate) {
    return buildPrivateMilestones(commits, earliestCommit, totalCommits);
  }
  const seen = new Set();
  const list = [];

  for (const c of commits) {
    const rawMsg = (c?.commit?.message || '').split('\n')[0].trim();
    if (!rawMsg) continue;
    const date = c?.commit?.author?.date || c?.commit?.committer?.date || '';
    const type = classifyCommit(rawMsg);
    // Skip redundant bare merge PR lines if we already have plenty of descriptive commits
    if (type === 'merge' && commits.length > 6 && list.length < 5) {
      const cleanedMerge = sanitizeText(rawMsg, isPrivate, 110);
      if (cleanedMerge === 'Merged feature update' || /^Merge pull request #\d+/i.test(rawMsg)) {
        continue;
      }
    }
    const text = sanitizeText(rawMsg, isPrivate, 110);
    if (!text) continue;
    const dedupeKey = text.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    list.push({
      date: date ? date.slice(0, 10) : '',
      type,
      message: text,
      sha: isPrivate ? null : (c.sha ? c.sha.slice(0, 7) : null),
      url: isPrivate ? null : (c.html_url || null),
    });
    if (list.length >= 5) break;
  }

  if (earliestCommit) {
    const eMsg = sanitizeText((earliestCommit?.commit?.message || '').split('\n')[0], isPrivate, 110);
    const eDate = (earliestCommit?.commit?.author?.date || earliestCommit?.commit?.committer?.date || '').slice(0, 10);
    if (eMsg && !seen.has(eMsg.toLowerCase())) {
      list.push({
        date: eDate,
        type: 'init',
        message: eMsg,
        sha: isPrivate ? null : (earliestCommit.sha ? earliestCommit.sha.slice(0, 7) : null),
        url: isPrivate ? null : (earliestCommit.html_url || null),
      });
    }
  }

  return list.slice(0, 6);
}

function isOwnerAuthoredCommit(commitObj, ownerName) {
  const login = commitObj?.author?.login || '';
  if (login && login.toLowerCase() === OWNER.toLowerCase()) return true;
  const authorName = (commitObj?.commit?.author?.name || '').trim().toLowerCase();
  if (ownerName && authorName && authorName === ownerName.trim().toLowerCase()) return true;
  return false;
}

async function findUserContributionsInFork(name, defaultBranch, ownerName) {
  const defaultRes = await ghRequest(
    `/repos/${OWNER}/${name}/commits?sha=${encodeURIComponent(defaultBranch)}&author=${OWNER}&per_page=100`
  );
  if (defaultRes.ok && Array.isArray(defaultRes.data) && defaultRes.data.length > 0) {
    return { commits: defaultRes.data, contributionBranch: defaultBranch };
  }

  const branchesRes = await ghRequest(`/repos/${OWNER}/${name}/branches?per_page=30`);
  if (!branchesRes.ok || !Array.isArray(branchesRes.data)) {
    return { commits: [], contributionBranch: null };
  }

  const candidates = branchesRes.data
    .map((b) => b.name)
    .filter((b) => b && b !== defaultBranch && !/^(release[\d.]|stable-)/i.test(b));

  const seen = new Set();
  const collected = [];
  let firstBranch = null;

  for (const branch of candidates) {
    // Compare against the fork's default branch so unlinked historical emails still match by author name
    const cmpRes = await ghRequest(
      `/repos/${OWNER}/${name}/compare/${encodeURIComponent(defaultBranch)}...${encodeURIComponent(branch)}`
    );
    let matches = [];
    if (cmpRes.ok && Array.isArray(cmpRes.data?.commits)) {
      matches = cmpRes.data.commits.filter((c) => isOwnerAuthoredCommit(c, ownerName));
    } else {
      const res = await ghRequest(
        `/repos/${OWNER}/${name}/commits?sha=${encodeURIComponent(branch)}&author=${OWNER}&per_page=100`
      );
      if (res.ok && Array.isArray(res.data)) {
        matches = res.data;
      }
    }

    if (matches.length > 0) {
      if (!firstBranch) firstBranch = branch;
      for (const c of matches) {
        if (c?.sha && !seen.has(c.sha)) {
          seen.add(c.sha);
          collected.push(c);
        }
      }
    }
  }

  collected.sort((a, b) => {
    const dA = new Date(a?.commit?.author?.date || a?.commit?.committer?.date || 0).getTime();
    const dB = new Date(b?.commit?.author?.date || b?.commit?.committer?.date || 0).getTime();
    return dB - dA;
  });

  return { commits: collected, contributionBranch: firstBranch };
}

function findExistingCustomThumbnail(repoName) {
  for (const ext of ['.webp', '.png', '.jpg', '.jpeg']) {
    const file = path.join(THUMB_DIR, `${repoName}${ext}`);
    if (fs.existsSync(file) && fs.statSync(file).size > 0) {
      return { relPath: `assets/thumbnails/${repoName}${ext}`, type: 'custom' };
    }
  }
  return null;
}

async function resolveThumbnail(repoEntry) {
  const custom = findExistingCustomThumbnail(repoEntry.name);
  if (custom) {
    return { thumbnail: custom.relPath, thumbnailType: custom.type, wroteFile: false };
  }

  // For newly discovered public repos, check if they include an explicit preview/thumbnail image
  if (!repoEntry.isPrivate) {
    const contents = await ghRequest(`/repos/${OWNER}/${repoEntry.name}/contents`);
    if (contents.ok && Array.isArray(contents.data)) {
      const candidate = contents.data.find((item) =>
        item.type === 'file' &&
        /^(preview|thumbnail)\.(webp|png|jpe?g)$/i.test(item.name) &&
        item.size > 0 &&
        item.size < 1_500_000 &&
        item.download_url
      );
      if (candidate) {
        const imgRes = await fetch(candidate.download_url, { headers: buildHeaders() });
        if (imgRes.ok) {
          const buf = Buffer.from(await imgRes.arrayBuffer());
          const ext = path.extname(candidate.name).toLowerCase();
          const outPath = path.join(THUMB_DIR, `${repoEntry.name}${ext}`);
          fs.writeFileSync(outPath, buf);
          return { thumbnail: `assets/thumbnails/${repoEntry.name}${ext}`, thumbnailType: 'repo-preview', wroteFile: true };
        }
      }
    }
  }

  // Fallback: generate deterministic themed SVG thumbnail matching the portfolio art direction
  const svg = generateSvgThumbnail(repoEntry);
  const outPath = path.join(THUMB_DIR, `${repoEntry.name}.svg`);
  let wroteFile = false;
  if (!fs.existsSync(outPath) || fs.readFileSync(outPath, 'utf8') !== svg) {
    fs.writeFileSync(outPath, svg, 'utf8');
    wroteFile = true;
  }
  return { thumbnail: `assets/thumbnails/${repoEntry.name}.svg`, thumbnailType: 'generated', wroteFile };
}

function writeGithubOutput(key, value) {
  const outFile = process.env.GITHUB_OUTPUT;
  if (!outFile) return;
  fs.appendFileSync(outFile, `${key}=${value}\n`, 'utf8');
}

function loadJsonIfExists(filePath, fallback) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }
  } catch (err) {
    console.warn(`Warning: failed to read ${filePath}: ${err.message}`);
  }
  return fallback;
}

function humanizeName(name) {
  return name
    .replace(/\.github\.io$/, '.github.io')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

async function main() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(THUMB_DIR, { recursive: true });

  const overrides = loadJsonIfExists(OVERRIDES_PATH, {});
  const previousData = loadJsonIfExists(OUTPUT_PATH, null);

  // Detect private access capability
  let hasPrivateAccess = false;
  if (TOKEN && !PUBLIC_ONLY_FLAG) {
    const me = await ghRequest('/user');
    if (me.ok && me.data?.login && me.data.login.toLowerCase() === OWNER.toLowerCase()) {
      hasPrivateAccess = true;
    }
  }

  console.log(`Sync mode: ${hasPrivateAccess ? 'FULL (public + private)' : 'PUBLIC-ONLY (preserving existing private showcase cards)'}`);

  // Fetch profile
  const profileRes = await ghRequest(`/users/${OWNER}`);
  const profileData = profileRes.ok ? profileRes.data : (previousData?.profile || {});
  const profile = {
    login: profileData.login || OWNER,
    name: profileData.name || 'Chris Long',
    avatarUrl: profileData.avatar_url || 'https://avatars.githubusercontent.com/u/1836567?v=4',
    htmlUrl: profileData.html_url || `https://github.com/${OWNER}`,
    company: profileData.company || null,
    location: profileData.location || null,
    followers: profileData.followers ?? 0,
    following: profileData.following ?? 0,
    createdAt: profileData.created_at || '2012-06-10T23:20:39Z',
  };

  // Fetch repositories
  const repoEndpoint = hasPrivateAccess
    ? '/user/repos?affiliation=owner&per_page=100&sort=pushed'
    : `/users/${OWNER}/repos?type=owner&per_page=100&sort=pushed`;
  const fetchedRepos = await fetchPaginated(repoEndpoint);
  if (fetchedRepos.length === 0) {
    throw new Error('Failed to fetch any repositories from GitHub API.');
  }

  let anyThumbWritten = false;
  const enrichedRepos = [];

  for (const repo of fetchedRepos) {
    const name = repo.name;
    const isPrivate = Boolean(repo.private);
    const isFork = Boolean(repo.fork);
    const defaultBranch = repo.default_branch || 'main';
    const override = overrides[name] || {};

    // For forks, include only if the owner has actually authored commits on default or feature branches
    let forkCommits = [];
    let contributionBranch = null;
    if (isFork) {
      const contrib = await findUserContributionsInFork(name, defaultBranch, profile.name);
      if (contrib.commits.length === 0) {
        console.log(`Skipping uncontributed fork: ${name}`);
        continue;
      }
      forkCommits = contrib.commits;
      contributionBranch = contrib.contributionBranch;
    }

    // Fetch languages
    const langRes = await ghRequest(`/repos/${OWNER}/${name}/languages`);
    const langObj = langRes.ok && langRes.data && typeof langRes.data === 'object' ? langRes.data : {};
    const totalBytes = Object.values(langObj).reduce((acc, v) => acc + (Number(v) || 0), 0);
    const languages = Object.entries(langObj)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([langName, bytes]) => ({
        name: langName,
        bytes,
        percent: totalBytes > 0 ? Math.max(1, Math.round((bytes / totalBytes) * 100)) : 0,
        color: LANG_COLORS[langName] || '#94A3B8',
      }));

    // Fork parent metadata
    let parentFullName = repo.parent?.full_name || null;
    let parentUrl = repo.parent?.html_url || null;
    if (isFork && !parentFullName) {
      const fullRes = await ghRequest(`/repos/${OWNER}/${name}`);
      if (fullRes.ok && fullRes.data?.parent) {
        parentFullName = fullRes.data.parent.full_name || null;
        parentUrl = fullRes.data.parent.html_url || null;
      }
    }

    // Fetch commits (use authored fork commits directly for contributed forks)
    let rawCommits = [];
    if (isFork) {
      rawCommits = forkCommits;
    } else {
      const commitsRes = await ghRequest(`/repos/${OWNER}/${name}/commits?per_page=100`);
      rawCommits = commitsRes.ok && Array.isArray(commitsRes.data) ? commitsRes.data : [];
    }

    // Self-sync infinite-loop prevention
    let botCommitCount = 0;
    if (name === SELF_REPO) {
      botCommitCount = rawCommits.filter(isBotSyncCommit).length;
      rawCommits = rawCommits.filter((c) => !isBotSyncCommit(c));
    }

    // Determine total commits & earliest commit
    let totalCommits = null;
    let earliestCommit = null;
    if (!isFork) {
      const headRes = await ghRequest(`/repos/${OWNER}/${name}/commits?per_page=1`);
      const lastPage = parseLastPage(headRes.headers?.get('link'));
      if (lastPage !== null) {
        totalCommits = name === SELF_REPO ? Math.max(rawCommits.length, lastPage - botCommitCount) : lastPage;
      } else {
        totalCommits = rawCommits.length;
      }

      if (totalCommits > rawCommits.length && totalCommits <= 5000) {
        const firstRes = await ghRequest(`/repos/${OWNER}/${name}/commits?per_page=1&page=${totalCommits}`);
        if (firstRes.ok && Array.isArray(firstRes.data) && firstRes.data.length > 0) {
          earliestCommit = firstRes.data[0];
        }
      } else if (rawCommits.length > 0) {
        earliestCommit = rawCommits[rawCommits.length - 1];
      }
    } else {
      totalCommits = rawCommits.length;
      earliestCommit = rawCommits.length > 0 ? rawCommits[rawCommits.length - 1] : null;
    }

    const lastCommitIso = rawCommits[0]?.commit?.author?.date || rawCommits[0]?.commit?.committer?.date || repo.pushed_at;
    const firstCommitIso = earliestCommit?.commit?.author?.date
      || earliestCommit?.commit?.committer?.date
      || repo.created_at;

    // For SELF_REPO and contributed forks, anchor pushedAt to authored commits
    const effectivePushedAt = (name === SELF_REPO || isFork) && lastCommitIso ? lastCommitIso : (repo.pushed_at || lastCommitIso);

    const { activitySeries, activityWindowLabel } = buildActivitySeries(rawCommits, firstCommitIso, lastCommitIso);
    const milestones = buildMilestones(rawCommits, earliestCommit, isPrivate, totalCommits);

    // Summary & metadata (use curated override or auto-generate from README/description)
    const inferred = inferMeta(repo, languages);
    let summary = override.summary || '';
    if (!summary) {
      if (repo.description && repo.description.trim().length > 20) {
        summary = sanitizeText(repo.description, isPrivate, 220);
      } else {
        const readmeRes = await ghRequest(`/repos/${OWNER}/${name}/readme`);
        if (readmeRes.ok && readmeRes.data?.content) {
          const decoded = Buffer.from(readmeRes.data.content, 'base64').toString('utf8');
          summary = cleanReadmeSummary(decoded);
        }
      }
      if (!summary) {
        summary = repo.description
          ? sanitizeText(repo.description, isPrivate, 220)
          : `${humanizeName(name)} — ${isFork ? 'open-source fork' : 'software project'} built with ${languages[0]?.name || repo.language || 'modern tools'}.`;
      }
    }

    const category = override.category || inferred.category;
    const accentColor = override.accentColor || inferred.accentColor;
    const displayName = override.displayName || humanizeName(name);
    const tagline = override.tagline || (repo.description ? sanitizeText(repo.description, isPrivate, 90) : `${category} project`);
    const highlights = Array.isArray(override.highlights) && override.highlights.length > 0
      ? override.highlights
      : languages.slice(0, 4).map((l) => l.name);
    const historyNote = override.historyNote || (
      isFork
        ? `Forked in ${formatMonthYear(repo.created_at)}${parentFullName ? ` from ${parentFullName}` : ''}.`
        : `Started in ${formatMonthYear(firstCommitIso)} with ${totalCommits ?? rawCommits.length} tracked commits${languages[0] ? ` centered on ${languages[0].name}` : ''}.`
    );

    const archRelPath = `assets/architecture/${name}.svg`;
    const archExists = fs.existsSync(path.join(ROOT, archRelPath));
    const architectureDiagram = archExists
      ? {
          src: archRelPath,
          title: override.architectureDiagram?.title || `${displayName} Architecture`,
          caption: override.architectureDiagram?.caption || 'High-level software and infrastructure architecture.',
        }
      : null;

    const screenshots = Array.isArray(override.screenshots)
      ? override.screenshots
          .filter((s) => s && typeof s.src === 'string' && fs.existsSync(path.join(ROOT, s.src)))
          .map((s) => ({ src: s.src, caption: String(s.caption || displayName) }))
      : [];

    const entry = {
      name,
      displayName,
      category,
      accentColor,
      tagline,
      summary,
      highlights,
      historyNote,
      isPrivate,
      isFork,
      isArchived: Boolean(repo.archived),
      url: isPrivate ? null : repo.html_url,
      homepage: isPrivate ? (override.publicDemoUrl || null) : (repo.homepage || null),
      relatedLink: !isPrivate && override.relatedLink?.url
        ? {
            label: String(override.relatedLink.label || 'Related Link'),
            url: String(override.relatedLink.url),
          }
        : null,
      parentFullName: isFork ? parentFullName : null,
      parentUrl: isFork ? parentUrl : null,
      contributionBranch: isFork ? contributionBranch : null,
      contributionBranchUrl: isFork && !isPrivate && contributionBranch && contributionBranch !== defaultBranch
        ? `${repo.html_url}/tree/${encodeURIComponent(contributionBranch)}`
        : null,
      defaultBranch: isPrivate ? null : defaultBranch,
      primaryLanguage: languages[0]?.name || repo.language || 'Mixed',
      languages,
      stars: isPrivate ? 0 : (repo.stargazers_count || 0),
      forks: isPrivate ? 0 : (repo.forks_count || 0),
      createdAt: repo.created_at,
      pushedAt: effectivePushedAt,
      firstCommitDate: firstCommitIso ? firstCommitIso.slice(0, 10) : null,
      lastCommitDate: lastCommitIso ? lastCommitIso.slice(0, 10) : null,
      totalCommits,
      activitySeries,
      activityWindowLabel,
      milestones,
      featuredOrder: typeof override.featuredOrder === 'number' ? override.featuredOrder : null,
      thumbnail: '',
      thumbnailType: 'generated',
      screenshots,
      architectureDiagram,
    };

    const thumbResult = await resolveThumbnail(entry);
    entry.thumbnail = thumbResult.thumbnail;
    entry.thumbnailType = thumbResult.thumbnailType;
    if (thumbResult.wroteFile) anyThumbWritten = true;

    enrichedRepos.push(entry);
  }

  // When running without private access, preserve existing private showcase cards so CI never wipes them
  if (!hasPrivateAccess && Array.isArray(previousData?.repos)) {
    const existingNames = new Set(enrichedRepos.map((r) => r.name));
    const preservedPrivate = previousData.repos.filter((r) => r.isPrivate && !existingNames.has(r.name));
    if (preservedPrivate.length > 0) {
      console.log(`Preserved ${preservedPrivate.length} private showcase card(s): ${preservedPrivate.map((r) => r.name).join(', ')}`);
      enrichedRepos.push(...preservedPrivate);
    }
  }

  // Sort: original projects first (by pushedAt desc), then forks (by pushedAt desc)
  enrichedRepos.sort((a, b) => {
    if (a.isFork !== b.isFork) return a.isFork ? 1 : -1;
    const tA = new Date(a.pushedAt || a.createdAt || 0).getTime();
    const tB = new Date(b.pushedAt || b.createdAt || 0).getTime();
    if (tB !== tA) return tB - tA;
    return a.name.localeCompare(b.name);
  });

  const originals = enrichedRepos.filter((r) => !r.isFork);
  const forks = enrichedRepos.filter((r) => r.isFork);
  const privateCount = enrichedRepos.filter((r) => r.isPrivate).length;
  const publicCount = enrichedRepos.length - privateCount;
  const totalOriginalCommits = originals.reduce((sum, r) => sum + (Number(r.totalCommits) || 0), 0);
  const totalCommits = enrichedRepos.reduce((sum, r) => sum + (Number(r.totalCommits) || 0), 0);
  const years = enrichedRepos
    .map((r) => {
      const y1 = r.firstCommitDate ? Number(r.firstCommitDate.slice(0, 4)) : NaN;
      const y2 = r.createdAt ? Number(r.createdAt.slice(0, 4)) : NaN;
      return Math.min(Number.isFinite(y1) ? y1 : 9999, Number.isFinite(y2) ? y2 : 9999);
    })
    .filter((y) => y < 9999);
  const latestYears = enrichedRepos
    .map((r) => (r.lastCommitDate || r.pushedAt || '').slice(0, 4))
    .map(Number)
    .filter((y) => Number.isFinite(y) && y > 2000);

  const nextData = {
    syncedAt: new Date().toISOString(),
    syncCapabilities: {
      privateAutoSync: hasPrivateAccess,
    },
    profile,
    stats: {
      totalRepos: enrichedRepos.length,
      originalRepos: originals.length,
      forkRepos: forks.length,
      publicRepos: publicCount,
      privateRepos: privateCount,
      totalOriginalCommits,
      totalCommits,
      activeSinceYear: years.length > 0 ? Math.min(...years) : 2015,
      latestYear: latestYears.length > 0 ? Math.max(...latestYears) : new Date().getUTCFullYear(),
    },
    repos: enrichedRepos,
  };

  // Idempotency comparison ignoring syncedAt
  const prevComparable = previousData
    ? JSON.stringify({ ...previousData, syncedAt: null })
    : '';
  const nextComparable = JSON.stringify({ ...nextData, syncedAt: null });

  if (prevComparable === nextComparable && !anyThumbWritten) {
    console.log('No changes detected — skipping write.');
    writeGithubOutput('changed', 'false');
    return;
  }

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(nextData, null, 2) + '\n', 'utf8');
  console.log(`Updated data/repos.json with ${enrichedRepos.length} repositories (${originals.length} original, ${forks.length} forks, ${privateCount} private).`);
  writeGithubOutput('changed', 'true');
}

main().catch((err) => {
  console.error('Sync failed:', err);
  process.exit(1);
});
