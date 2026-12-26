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

// `gap` is empty space under the card, so cards that sit side by side or stack
// on a phone don't touch: GitHub removes margins from the README.
function card(t, width, height, body, title, gap = 0) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height + gap}" viewBox="0 0 ${width} ${height + gap}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>
  text { font-family: ${MONO}; }
  .ink { fill: ${t.ink}; } .muted { fill: ${t.muted}; } .faint { fill: ${t.faint}; }
  .accent { fill: ${t.accent}; } .accent2 { fill: ${t.accent2}; } .good { fill: ${t.good}; }
  @keyframes in { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: none; } }
  .row { animation: in .5s ease-out both; }
  @keyframes twinkle { 0%, 100% { opacity: .15; } 50% { opacity: 1; } }
  @keyframes shine { 0%, 12%, 100% { opacity: 1; } 5% { opacity: .35; } }
  @keyframes caret { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
  @keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
  .twinkle { animation: twinkle 4s ease-in-out infinite; }
  .shine { animation: shine 7s linear infinite; }
  .caret { animation: caret 1.1s linear infinite; }
  .blink { animation: blink 5s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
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
        const fill = (col + c + r) % 5 === 0 ? t.accent2 : t.accent;
        cells.push(
          `<rect x="${x}" y="${y}" width="${px - 2}" height="${px - 2}" rx="1.5" fill="${fill}" class="shine" style="animation-delay:${(2 + (col + c) * 0.05 + r * 0.05).toFixed(2)}s"/>`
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

const TITLE = 'Pushkar Jha, CS student and Android, iOS and embedded systems developer';
const LINES = [
  ['role', 'CS Student · Android, iOS &amp; Embedded Developer'],
  ['now', 'Intern @ Skyjumper'],
  ['stack', 'Java · Kotlin · Swift · C++ · TypeScript · ESP32'],
  ['portfolio', 'sylk.monster'],
];

// The portfolio opens by asking for moonshine or sunlight, so the dark card
// gets a pixel moon and the light one a sun.
function sky(t, cx, cy, px, stars) {
  const dark = t === THEMES.dark;
  const cells = [];
  const at = (c, r, fill, extra = '') =>
    cells.push(`<rect x="${cx + c * px}" y="${cy + r * px}" width="${px - 1}" height="${px - 1}" fill="${fill}"${extra}/>`);
  for (let r = -5; r <= 5; r++)
    for (let c = -5; c <= 5; c++) {
      const d = Math.hypot(c, r);
      if (dark) {
        if (d < 5.3 && Math.hypot(c - 2.6, r + 1.6) > 4.4) at(c, r, d > 4.3 ? t.accent : t.accent2);
      } else if (d < 3.4) at(c, r, d > 2.4 ? t.accent : t.accent2);
      else if ((c === 0 || r === 0 || Math.abs(c) === Math.abs(r)) && d > 4.2 && d < 5.7)
        at(c, r, t.accent2, ` class="twinkle" style="animation-delay:${((Math.abs(c) + r + 5) * 0.15).toFixed(2)}s"`);
    }
  const dots = stars.map(
    ([x, y, s], i) =>
      `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${i % 3 ? t.accent : t.accent2}" class="twinkle" style="animation-delay:${((i * 1.3) % 4).toFixed(1)}s"/>`
  );
  return dots.join('') + cells.join('');
}

function header(t) {
  const W = 1000;
  const H = 240;
  const x = 404;
  const rows = LINES.map(
    ([k, v], i) => `<g class="row" style="animation-delay:${0.2 + i * 0.12}s">
  <text x="${x}" y="${120 + i * 28}" font-size="15"><tspan class="accent" font-weight="700">${k.padEnd(10, ' ').replace(/ /g, '&#160;')}</tspan><tspan class="faint">:: </tspan><tspan class="${k === 'portfolio' ? 'accent2' : 'ink'}">${v}</tspan>${k === 'portfolio' ? '<tspan class="accent2 caret">&#160;▍</tspan>' : ''}</text>
</g>`
  ).join('\n');
  const stars = [[690, 34, 4], [742, 62, 3], [782, 28, 3], [828, 66, 4], [868, 30, 3], [972, 40, 4], [962, 96, 3], [980, 150, 3], [930, 206, 4], [790, 214, 3], [860, 184, 3], [24, 28, 3], [376, 30, 4], [30, 212, 4], [214, 216, 3], [382, 208, 3]];
  const body = `${sky(t, 912, 58, 7, stars)}
${wordmark(t, 'SYLK', 42, 72, 14)}
<text x="${x}" y="72" font-size="22" font-weight="700" class="ink row">Pushkar Jha <tspan class="muted" font-size="15" font-weight="400">@${LOGIN}</tspan></text>
${rows}`;
  return card(t, W, H, body, TITLE);
}

/** The same card stacked, so its text stays readable on a phone. */
function headerPhone(t) {
  const W = 420;
  const H = 330;
  const rows = LINES.map(
    ([k, v], i) => `<text x="18" y="${226 + i * 25}" font-size="11.5" class="row" style="animation-delay:${0.2 + i * 0.12}s"><tspan class="accent" font-weight="700">${k === 'portfolio' ? 'site' : k}</tspan><tspan x="66" class="${k === 'portfolio' ? 'accent2' : 'ink'}">${v}</tspan></text>`
  ).join('\n');
  const stars = [[300, 30, 3], [334, 74, 3], [396, 104, 3], [18, 20, 3], [200, 24, 3], [320, 128, 4], [392, 160, 3], [270, 156, 3]];
  const body = `${sky(t, 366, 46, 6, stars)}
${wordmark(t, 'SYLK', 24, 46, 11)}
<text x="18" y="184" font-size="20" font-weight="700" class="ink row">Pushkar Jha <tspan class="muted" font-size="13" font-weight="400">@${LOGIN}</tspan></text>
${rows}`;
  return card(t, W, H, body, TITLE);
}

/** A row of pixels between sections. */
function divider(t) {
  const cells = [];
  for (let i = 0; i < 71; i++) {
    const near = 1 - Math.abs(i - 35) / 36;
    cells.push(
      `<g opacity="${near.toFixed(2)}"><rect x="${4 + i * 14}" y="${i % 2 ? 4 : 10}" width="6" height="6" rx="1" fill="${i % 7 === 0 ? t.accent2 : t.accent}" class="twinkle" style="animation-delay:${(i * 0.09).toFixed(2)}s"/></g>`
    );
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="20" viewBox="0 0 1000 20" aria-hidden="true">
<style>
  @keyframes twinkle { 0%, 100% { opacity: .25; } 50% { opacity: 1; } }
  .twinkle { animation: twinkle 3.2s ease-in-out infinite; }
  @media (prefers-reduced-motion: reduce) { .twinkle { animation: none; } }
</style>
${cells.join('')}
</svg>
`;
}

// ── Project cards ─────────────────────────────────────────────────────────

// Icons: # accent, o warm, i ink, d faint, 1-3 warm and twinkling in turn.
const PROJECTS = [
  {
    file: 'halcam',
    name: 'HalCam',
    where: 'halcam.sylk.monster',
    text: ['Turns an Android phone or', 'iPhone into a 2000s digicam.', 'Film looks live in the', 'viewfinder, works offline.'],
    stack: 'TypeScript · WebGL2 · Java · Swift',
    icon: ['..####........', '.############.', '.#dd######11#.', '.####iiii####.', '.###iddddi###.', '.###idoodi###.', '.###idoodi###.', '.###iddddi###.', '.####iiii####.', '.############.'],
  },
  {
    file: 'copify',
    name: 'Copify',
    where: 'copify.sylk.monster',
    text: ['Move text, media and files', 'between devices with a short', 'code, end-to-end encrypted or', 'straight over your Wi-Fi.'],
    stack: 'Next.js · Supabase · WebRTC',
    icon: ['####......####', '#dd#......#dd#', '#dd#......#dd#', '#dd#......#dd#', '#dd#.1.2.3#dd#', '#dd#......#dd#', '#dd#......#dd#', '#dd#......#dd#', '#ii#......#ii#', '####......####'],
  },
  {
    file: 'vision-aid',
    name: 'Vision-Aid',
    where: 'code ↗',
    text: ['A wearable for visually', 'impaired people: it sees what', 'is around you, says it aloud', 'and can send an SOS.'],
    stack: 'ESP32 · C++ · Kotlin · YOLO',
    blink: true,
    icon: ['..............', '....######....', '..##iiiiii##..', '.#iii####iii#.', '#iii##oo##iii#', '#iii##oo##iii#', '.#iii####iii#.', '..##iiiiii##..', '....######....', '..............'],
  },
];

// Three of these fit in one row of the profile page.
function project(t, p) {
  const W = 264;
  const H = 204;
  const fills = { '#': t.accent, o: t.accent2, i: t.ink, d: t.faint };
  const px = 4;
  const icon = p.icon
    .flatMap((row, y) =>
      [...row].map((ch, x) => {
        if (ch === '.') return '';
        const n = Number(ch);
        return `<rect x="${W - 20 - 14 * px + x * px}" y="${22 + y * px}" width="${px - 0.5}" height="${px - 0.5}" fill="${fills[ch] ?? t.accent2}"${n ? ` class="twinkle" style="animation-delay:${n * 0.5}s;animation-duration:2.4s"` : ''}/>`;
      })
    )
    .join('');
  const body = `<g${p.blink ? ' class="blink"' : ''}>${icon}</g>
<text x="20" y="42" font-size="19" font-weight="700" class="ink">${p.name}</text>
<text x="20" y="62" font-size="12" class="accent2">${p.where}</text>
${p.text.map((line, i) => `<text x="20" y="${96 + i * 18}" font-size="12" class="muted">${esc(line)}</text>`).join('\n')}
<text x="20" y="182" font-size="11" class="accent">${esc(p.stack)}</text>`;
  return card(t, W, H, body, `${p.name}: ${p.text.join(' ')}`, 8);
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
  return card(t, W, H, body, 'GitHub activity for the last year', 10);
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
  return card(t, W, H, body, 'Top languages across public repositories', 10);
}

// ── Write ─────────────────────────────────────────────────────────────────

mkdirSync(OUT, { recursive: true });
const write = (name, svg) => writeFileSync(new URL(name, OUT), svg);

for (const [mode, t] of Object.entries(THEMES)) {
  write(`header-${mode}.svg`, header(t));
  write(`header-phone-${mode}.svg`, headerPhone(t));
  write(`divider-${mode}.svg`, divider(t));
  for (const p of PROJECTS) write(`project-${p.file}-${mode}.svg`, project(t, p));
}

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
