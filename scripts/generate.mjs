// Draws the cards on the profile README as SVG files in assets/, each in a
// dark and a light version. Run by .github/workflows/profile.yml every day.
//
//   GITHUB_TOKEN=... node scripts/generate.mjs
//
// Needs Node 20+ (built-in fetch). No dependencies.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const LOGIN = 'entr0py-y';
const OUT = new URL('../assets/', import.meta.url);

// Colours taken from the profile picture: violet backdrop, warm skin tone,
// ink-black hair and an off-white collar.
const THEMES = {
  dark: {
    bg: '#131117',
    border: '#2c2735',
    ink: '#ece8f3',
    muted: '#8e86a0',
    faint: '#463f55',
    accent: '#9c87d0',
    accent2: '#e8c3a5',
    good: '#c9bce9',
    empty: '#1d1a24',
  },
  light: {
    bg: '#faf9fc',
    border: '#e3deec',
    ink: '#17151c',
    muted: '#6f687d',
    faint: '#cdc5db',
    accent: '#5f4b94',
    accent2: '#b07f5f',
    good: '#5f4b94',
    empty: '#eeeaf4',
  },
};

const MONO = "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace";

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function card(t, width, height, body, title) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>
  text { font-family: ${MONO}; }
  .ink { fill: ${t.ink}; } .muted { fill: ${t.muted}; } .faint { fill: ${t.faint}; }
  .accent { fill: ${t.accent}; } .accent2 { fill: ${t.accent2}; } .good { fill: ${t.good}; }
  @keyframes in { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: none; } }
  .row { animation: in .5s ease-out both; }
</style>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="10" fill="${t.bg}" stroke="${t.border}"/>
${body}
</svg>
`;
}

// ── Header ────────────────────────────────────────────────────────────────

// 5×7 pixel letters for the wordmark.
const GLYPHS = {
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
};

function wordmark(t, word, x0, y0, px) {
  const cells = [];
  let col = 0;
  for (const ch of word) {
    GLYPHS[ch].forEach((row, r) =>
      [...row].forEach((on, c) => {
        if (on !== '1') return;
        const x = x0 + (col + c) * px;
        const y = y0 + r * px;
        const delay = ((col + c) * 0.06 + r * 0.03).toFixed(2);
        const fill = (col + c + r) % 5 === 0 ? t.accent2 : t.accent;
        cells.push(
          `<rect x="${x}" y="${y}" width="${px - 2}" height="${px - 2}" rx="1.5" fill="${fill}" style="animation: in .6s ease-out ${delay}s both"/>`
        );
      })
    );
    col += 6;
  }
  // A faint dotted field behind the letters.
  const dots = [];
  for (let r = -1; r <= 7; r++)
    for (let c = -1; c <= col - 1; c++)
      if ((r + c) % 2 === 0) dots.push(`<circle cx="${x0 + c * px + px / 2 - 1.5}" cy="${y0 + r * px + px / 2 - 1.5}" r="1" fill="${t.faint}"/>`);
  return dots.join('') + cells.join('');
}

function header(t) {
  const W = 1000;
  const H = 240;
  const lines = [
    ['role', 'CS Student · Android &amp; Embedded Systems Developer'],
    ['now', 'Intern @ Skyjumper'],
    ['stack', 'Java · Kotlin · C/C++ · Python · TypeScript · ESP32'],
    ['portfolio', 'sylk.monster'],
  ];
  const x = 404;
  const rows = lines
    .map(
      ([k, v], i) => `<g class="row" style="animation-delay:${0.4 + i * 0.12}s">
  <text x="${x}" y="${120 + i * 28}" font-size="15"><tspan class="accent" font-weight="700">${k.padEnd(10, ' ').replace(/ /g, '&#160;')}</tspan><tspan class="faint">:: </tspan><tspan class="${k === 'portfolio' ? 'accent2' : 'ink'}">${v}</tspan></text>
</g>`
    )
    .join('\n');
  const body = `${wordmark(t, 'SYLK', 42, 72, 14)}
<text x="${x}" y="72" font-size="22" font-weight="700" class="ink row">Pushkar Jha <tspan class="muted" font-size="15" font-weight="400">@${LOGIN}</tspan></text>
${rows}`;
  return card(t, W, H, body, 'Pushkar Jha, CS student and Android and embedded systems developer');
}

// ── GitHub data ───────────────────────────────────────────────────────────

async function gql(query, variables) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('GITHUB_TOKEN is not set');
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-cards' },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(JSON.stringify(json.errors ?? json));
  return json.data;
}

async function loadStats() {
  const to = new Date();
  const from = new Date(to.getTime() - 365 * 24 * 3600 * 1000);
  const data = await gql(
    `query($login: String!, $from: DateTime!, $to: DateTime!) {
      user(login: $login) {
        contributionsCollection(from: $from, to: $to) {
          totalCommitContributions
          restrictedContributionsCount
          totalPullRequestContributions
          contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
        }
        repositories(ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC, first: 100) {
          totalCount
          nodes {
            stargazerCount
            languages(first: 20, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name color } } }
          }
        }
      }
    }`,
    { login: LOGIN, from: from.toISOString(), to: to.toISOString() }
  );
  const u = data.user;
  const cc = u.contributionsCollection;
  const days = cc.contributionCalendar.weeks.flatMap((w) => w.contributionDays);

  // Streaks: the current one may end today or yesterday (today isn't over).
  let max = 0;
  let run = 0;
  for (const d of days) {
    run = d.contributionCount > 0 ? run + 1 : 0;
    max = Math.max(max, run);
  }
  let cur = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].contributionCount > 0) cur++;
    else if (i === days.length - 1) continue;
    else break;
  }

  const langs = new Map();
  for (const repo of u.repositories.nodes)
    for (const e of repo.languages.edges) {
      const prev = langs.get(e.node.name) ?? { size: 0, color: e.node.color };
      prev.size += e.size;
      langs.set(e.node.name, prev);
    }

  return {
    commits: cc.totalCommitContributions + cc.restrictedContributionsCount,
    contributions: cc.contributionCalendar.totalContributions,
    repos: u.repositories.totalCount,
    stars: u.repositories.nodes.reduce((n, r) => n + r.stargazerCount, 0),
    prs: cc.totalPullRequestContributions,
    streak: { cur, max },
    pulse: days.slice(-28).map((d) => d.contributionCount),
    langs: [...langs.entries()].sort((a, b) => b[1].size - a[1].size),
  };
}

// ── Stats cards ───────────────────────────────────────────────────────────

const stamp = () => new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';

function telemetry(t, s) {
  const W = 440;
  const H = 260;
  const items = [
    ['commits (1y)', s.commits, 'accent2'],
    ['contributions (1y)', s.contributions, 'good'],
    ['public repos', s.repos, 'ink'],
    ['stars earned', s.stars, 'accent'],
    ['pull requests', s.prs, 'ink'],
    ['streak (cur / max)', `${s.streak.cur}d / ${s.streak.max}d`, 'accent2'],
  ];
  const rows = items
    .map(
      ([k, v, cls], i) => `<g class="row" style="animation-delay:${0.1 + i * 0.07}s">
  <rect x="24" y="${66 + i * 24}" width="2" height="16" fill="${t.border}"/>
  <text x="36" y="${79 + i * 24}" font-size="13" class="ink">${k}</text>
  <text x="${W - 24}" y="${79 + i * 24}" font-size="13" text-anchor="end" font-weight="700" class="${cls}">${esc(v)}</text>
</g>`
    )
    .join('\n');
  const peak = Math.max(1, ...s.pulse);
  const cell = (W - 48) / 28;
  const pulse = s.pulse
    .map((n, i) => {
      const level = n === 0 ? 0 : Math.ceil((n / peak) * 3);
      const fill = [t.empty, t.faint, t.accent, t.accent2][level];
      return `<rect x="${(24 + i * cell).toFixed(1)}" y="228" width="${(cell - 3).toFixed(1)}" height="10" rx="2" fill="${fill}"/>`;
    })
    .join('');
  const body = `<text x="24" y="36" font-size="14" font-weight="700" class="accent">$ git log --shortstat</text>
<text x="${W - 24}" y="36" font-size="12" text-anchor="end" class="muted">@${LOGIN}</text>
<rect x="24" y="48" width="${W - 48}" height="1" fill="${t.border}"/>
${rows}
<text x="24" y="218" font-size="11" class="muted">28-day pulse</text>
${pulse}`;
  return card(t, W, H, body, 'GitHub activity for the last year');
}

function languages(t, s) {
  const W = 440;
  const H = 260;
  const top = s.langs.slice(0, 6);
  const total = s.langs.reduce((n, [, v]) => n + v.size, 0) || 1;
  const barX = 150;
  const barW = W - barX - 90;
  const rows = top
    .map(([name, v], i) => {
      const pct = (v.size / total) * 100;
      const y = 72 + i * 26;
      return `<g class="row" style="animation-delay:${0.1 + i * 0.07}s">
  <text x="24" y="${y + 10}" font-size="13" class="ink">${esc(name)}</text>
  <rect x="${barX}" y="${y}" width="${barW}" height="11" rx="2" fill="${t.empty}"/>
  <rect x="${barX}" y="${y}" width="${Math.max(3, (pct / 100) * barW).toFixed(1)}" height="11" rx="2" fill="${v.color ?? t.accent}"/>
  <text x="${W - 24}" y="${y + 10}" font-size="13" text-anchor="end" class="ink">${pct.toFixed(1)}%</text>
</g>`;
    })
    .join('\n');
  const body = `<text x="24" y="36" font-size="14" font-weight="700" class="accent">$ tokei --sort bytes</text>
<text x="${W - 24}" y="36" font-size="12" text-anchor="end" class="muted">top languages</text>
<rect x="24" y="48" width="${W - 48}" height="1" fill="${t.border}"/>
${rows}
<text x="${W - 24}" y="240" font-size="11" text-anchor="end" class="muted">synced ${stamp()}</text>`;
  return card(t, W, H, body, 'Top languages across public repositories');
}

// ── Write ─────────────────────────────────────────────────────────────────

mkdirSync(OUT, { recursive: true });
const write = (name, svg) => writeFileSync(new URL(name, OUT), svg);

for (const [mode, t] of Object.entries(THEMES)) write(`header-${mode}.svg`, header(t));

const stats = await loadStats();
for (const [mode, t] of Object.entries(THEMES)) {
  write(`telemetry-${mode}.svg`, telemetry(t, stats));
  write(`languages-${mode}.svg`, languages(t, stats));
}
// GitHub and browsers cache images by URL, so give every card a new version
// in the README each run; otherwise visitors keep seeing the old picture.
const readme = new URL('../README.md', import.meta.url);
const version = new Date().toISOString().slice(0, 16).replace(/\D/g, '');
writeFileSync(
  readme,
  readFileSync(readme, 'utf8').replace(/(assets\/[\w-]+\.svg)(\?v=\d+)?/g, `$1?v=${version}`)
);

console.log(`cards written · ${stats.commits} commits · ${stats.repos} repos · streak ${stats.streak.cur}/${stats.streak.max}`);
