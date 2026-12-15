import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { processAvatarGrid } from './lib/avatar.mjs';
import {
  renderAboutCard,
  renderFooterCard,
  renderHeaderCard,
  renderLanguagesCard,
  renderLinkCard,
  renderProjectCard,
  renderProjectsHeadingCard,
  renderStackCard,
  renderStatsCard,
  renderStreakCard,
} from './lib/cards.mjs';
import { validateSvg } from './lib/svg.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const CARDS_DIR = path.join(__dirname, 'cards');
const README_PATH = path.join(ROOT, 'README.md');

function getSampleData() {
  const weeks = [];
  const baseDate = new Date('2026-01-01T00:00:00Z');
  for (let w = 0; w < 53; w++) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      const dt = new Date(baseDate.getTime() + (w * 7 + d) * 86400000);
      const iso = dt.toISOString().slice(0, 10);
      const isStreak = w >= 20 && w <= 23;
      const count = isStreak ? ((w + d) % 5) + 2 : ((w * 3 + d * 7) % 6 === 0 ? 0 : (w + d) % 4);
      week.push({ date: iso, count, weekday: d });
    }
    weeks.push(week);
  }
  return {
    isSample: true,
    stats: {
      commits: 342,
      prs: 28,
      issues: 14,
      stars: 46,
      repos: 19,
      followers: 24,
    },
    calendar: {
      totalContributions: 486,
      weeks,
      longestStreak: { count: 28, startDate: '2026-05-21', endDate: '2026-06-17' },
      currentStreak: { count: 7, startDate: '2026-12-09', endDate: '2026-12-15' },
    },
    languages: [
      { name: 'Python', size: 68000 },
      { name: 'Jupyter Notebook', size: 16000 },
      { name: 'JavaScript', size: 9000 },
      { name: 'HTML', size: 4000 },
      { name: 'CSS', size: 3000 },
    ],
  };
}

function pictureTag(name, alt, width) {
  return [
    `<picture>`,
    `  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg" />`,
    `  <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg" />`,
    `  <img alt="${alt}" src="profile/cards/${name}-light.svg" width="${width}" />`,
    `</picture>`,
  ].join('\n');
}

function buildReadme(config) {
  const lines = [
    `<div align="center">`,
    ``,
    pictureTag('header', `${config.name} - ${config.role}`, '100%'),
    ``,
    pictureTag('about', `About ${config.name} as a git log graph`, '100%'),
    ``,
    pictureTag('stack', `${config.name}'s tech stack`, '100%'),
    ``,
    `<p>`,
    `  ${pictureTag('stats', `${config.username} GitHub statistics`, '49%').replace(/\n/g, '\n  ')}`,
    `  ${pictureTag('languages', `${config.username} top programming languages`, '49%').replace(/\n/g, '\n  ')}`,
    `</p>`,
    ``,
    pictureTag('streak', `${config.username} GitHub contribution streak`, '100%'),
    ``,
    pictureTag('projects-heading', 'Featured Projects', '100%'),
    ``,
  ];

  // Projects in pairs at 49%
  for (let i = 0; i < config.projects.length; i += 2) {
    lines.push(`<p>`);
    for (let j = i; j < Math.min(i + 2, config.projects.length); j++) {
      const p = config.projects[j];
      lines.push(`  <a href="${p.link}">`);
      lines.push(
        `    ${pictureTag(`project-${j}`, `${p.name}: ${p.description}`, '49%').replace(/\n/g, '\n    ')}`
      );
      lines.push(`  </a>`);
    }
    lines.push(`</p>`);
    lines.push(``);
  }

  // Links at 23% each
  lines.push(`<p>`);
  config.links.forEach((l, i) => {
    lines.push(`  <a href="${l.url}">`);
    lines.push(
      `    ${pictureTag(`link-${i}`, `${l.label} - ${l.sublabel}`, '23%').replace(/\n/g, '\n    ')}`
    );
    lines.push(`  </a>`);
  });
  lines.push(`</p>`);
  lines.push(``);
  lines.push(pictureTag('footer', 'git push origin main - Everything up-to-date', '100%'));
  lines.push(``);
  lines.push(`</div>`);
  lines.push(``);

  return lines.join('\n');
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  let data;
  try {
    data = JSON.parse(await fs.readFile(DATA_PATH, 'utf8'));
  } catch {
    data = getSampleData();
    console.log('No profile/data/github.json found; rendering with sample data.');
  }

  const avatarPath = path.resolve(ROOT, config.avatar || 'profile/avatar.png');
  const avatarGrid = await processAvatarGrid(avatarPath, 40);

  await fs.mkdir(CARDS_DIR, { recursive: true });

  const outputs = [];
  for (const mode of ['light', 'dark']) {
    const palette = config.colors[mode];

    outputs.push([`header-${mode}.svg`, await renderHeaderCard({ config, avatarGrid, palette, mode })]);
    outputs.push([`about-${mode}.svg`, await renderAboutCard({ config, palette })]);
    outputs.push([`stack-${mode}.svg`, await renderStackCard({ config, palette })]);
    outputs.push([`stats-${mode}.svg`, await renderStatsCard({ data, palette })]);
    outputs.push([`languages-${mode}.svg`, await renderLanguagesCard({ data, palette })]);
    outputs.push([`streak-${mode}.svg`, await renderStreakCard({ data, palette })]);
    outputs.push([`projects-heading-${mode}.svg`, await renderProjectsHeadingCard({ palette })]);

    for (let i = 0; i < config.projects.length; i++) {
      outputs.push([
        `project-${i}-${mode}.svg`,
        await renderProjectCard({ project: config.projects[i], index: i, palette }),
      ]);
    }

    for (let i = 0; i < config.links.length; i++) {
      outputs.push([
        `link-${i}-${mode}.svg`,
        await renderLinkCard({ link: config.links[i], index: i, palette }),
      ]);
    }

    outputs.push([`footer-${mode}.svg`, await renderFooterCard({ palette })]);
  }

  for (const [filename, svg] of outputs) {
    validateSvg(svg, filename);
    await fs.writeFile(path.join(CARDS_DIR, filename), svg, 'utf8');
  }

  const readme = buildReadme(config);
  await fs.writeFile(README_PATH, readme, 'utf8');

  console.log(`Rendered and validated ${outputs.length} SVG cards into profile/cards/ and updated README.md.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
