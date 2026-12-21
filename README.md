# alcamie101.github.io

Automated GitHub Project Atlas & living portfolio for **Chris Long (`@alcamie101`)**.

Live site: **https://alcamie101.github.io/**

## What It Does

- Showcases every **original repository** in the `alcamie101` account (public + high-level private showcase cards) plus **contributed forks** where `alcamie101` has actually authored commits (on the default branch or feature branches). Uncontributed forks are automatically skipped.
- Displays **custom-illustrated 16:9 thumbnails** (`assets/thumbnails/*.webp`) for current repositories and automatically generates matching **themed SVG artwork** for any newly created repository discovered during sync.
- Tracks project lifecycles, language composition, 12-period commit activity sparklines, and milestone histories spanning 2015 to today.
- **Strictly protects private repositories**: private cards never expose source links, commit SHAs, commit URLs, local URLs, emails, or environment variable names.
- **Zero npm dependencies**: everything runs on vanilla HTML/CSS/JS and Node.js 22 built-ins.

## Architecture

| Path | Purpose |
| :--- | :--- |
| `index.html`, `styles.css`, `app.js` | Static responsive portfolio UI (dark/light themes, tabs, search, filters, history modal) |
| `data/overrides.json` | Curated high-level titles, summaries, categories, accents, and history notes |
| `data/repos.json` | Auto-generated catalog read by the site at runtime |
| `assets/thumbnails/` | Optimized custom `.webp` thumbnails + auto-generated `.svg` thumbnails for new repos |
| `scripts/sync-repos.mjs` | Zero-dependency GitHub API sync, sanitization, idempotency check, and thumbnail resolver |
| `scripts/generate-thumbnail.mjs` | Deterministic architectural SVG thumbnail generator for new repositories |
| `.github/workflows/sync-and-deploy.yml` | Hourly sync + GitHub Pages deployment workflow |

## Automation Triggers

The workflow `.github/workflows/sync-and-deploy.yml` runs on:

1. **Every push** to `master`
2. **Hourly schedule** (`0 * * * *`) — discovers newly created repos and new commits across the account
3. **Manual trigger** (`workflow_dispatch`) from the Actions tab
4. **Instant webhook** (`repository_dispatch` with event type `repo-updated`)

Self-sync commits made by `github-actions[bot]` (`chore(sync): ...`) are filtered out when computing repository stats, and `data/repos.json` is only rewritten when data actually changes (ignoring `syncedAt`), preventing empty or looping commits.

## Enabling Automated Private-Repo Sync

Without extra configuration, GitHub Actions syncs all **public** repositories automatically and preserves existing **private showcase cards** in `data/repos.json` without overwriting them.

To let the hourly workflow automatically detect new private repos and private commit updates:

1. Go to **GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Grant access to **All repositories** with only read-only permissions:
   - **Contents**: Read-only
   - **Metadata**: Read-only
3. Copy the token and add it as a repository secret in `alcamie101/alcamie101.github.io`:
   - **Settings → Secrets and variables → Actions → New repository secret**
   - Name: `PORTFOLIO_TOKEN`
   - Value: your read-only token

### Optional: Instant Push Trigger from Other Repos

To trigger an immediate rebuild whenever you push to another repository, add this tiny workflow step there (using a token with `contents: write` on `alcamie101.github.io`):

```bash
curl -X POST \
  -H "Accept: application/vnd.github+json" \
  -H "Authorization: Bearer $SITE_DISPATCH_TOKEN" \
  https://api.github.com/repos/alcamie101/alcamie101.github.io/dispatches \
  -d '{"event_type":"repo-updated"}'
```

## Local Development & Manual Sync

```bash
# Refresh data/repos.json with full access (using your authenticated gh CLI)
GITHUB_TOKEN="$(gh auth token)" node scripts/sync-repos.mjs

# Test public-only fallback (verifies private showcase cards are preserved)
node scripts/sync-repos.mjs --public-only

# Preview locally
python3 -m http.server 8765
```

## License

MIT — see [LICENSE](LICENSE).
