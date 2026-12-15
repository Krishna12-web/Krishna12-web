import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const CARDS_DIR = path.join(__dirname, 'cards');
const PORT = Number(process.env.PORT || 4173);

function renderStackHtml(config, mode) {
  const card = (name, alt, w) =>
    `<img src="/profile/cards/${name}-${mode}.svg" alt="${alt}" style="width:${w};display:inline-block;vertical-align:top;" />`;

  const projectsHtml = [];
  for (let i = 0; i < config.projects.length; i += 2) {
    const pair = [];
    for (let j = i; j < Math.min(i + 2, config.projects.length); j++) {
      const p = config.projects[j];
      pair.push(
        `<a href="${p.link}" target="_blank" rel="noreferrer" style="display:inline-block;width:49%;">${card(`project-${j}`, p.name, '100%')}</a>`
      );
    }
    projectsHtml.push(`<div class="row-pair">${pair.join('\n')}</div>`);
  }

  const linksHtml = config.links
    .map(
      (l, i) =>
        `<a href="${l.url}" target="_blank" rel="noreferrer" style="display:inline-block;width:23%;">${card(`link-${i}`, l.label, '100%')}</a>`
    )
    .join('\n');

  return `
    <section class="gh-frame gh-${mode}">
      <div class="gh-label">${mode.toUpperCase()} MODE (GitHub README width: 896px)</div>
      <div class="gh-readme">
        ${card('header', config.name, '100%')}
        ${card('about', 'About me', '100%')}
        ${card('stack', 'Tech Stack', '100%')}
        <div class="row-pair">
          <div style="width:49%;display:inline-block;">${card('stats', 'GitHub Stats', '100%')}</div>
          <div style="width:49%;display:inline-block;">${card('languages', 'Languages', '100%')}</div>
        </div>
        ${card('streak', 'Contribution Streak', '100%')}
        ${card('projects-heading', 'Featured Projects', '100%')}
        ${projectsHtml.join('\n')}
        <div class="row-links">${linksHtml}</div>
        ${card('footer', 'Footer', '100%')}
      </div>
    </section>
  `;
}

const server = http.createServer(async (req, res) => {
  try {
    const urlPath = (req.url || '/').split('?')[0];
    if (urlPath === '/' || urlPath === '/index.html') {
      const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
      const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${config.username} — Profile Cards Preview</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 28px 16px 64px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      background: #e5e7eb;
      color: #111827;
    }
    .wrap {
      max-width: 960px;
      margin: 0 auto 40px;
    }
    .gh-frame {
      max-width: 928px;
      margin: 0 auto 40px;
      padding: 16px;
      border-radius: 12px;
      border: 1px solid #d0d7de;
    }
    .gh-light { background: #ffffff; color: #1f2328; }
    .gh-dark { background: #0d1117; color: #e6edf3; border-color: #30363d; }
    .gh-label {
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.04em;
      margin-bottom: 12px;
      opacity: 0.75;
    }
    .gh-readme {
      width: 100%;
      max-width: 896px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .row-pair, .row-links {
      display: flex;
      justify-content: space-between;
      align-items: stretch;
      gap: 8px;
    }
    a { text-decoration: none; }
  </style>
</head>
<body>
  ${renderStackHtml(config, 'light')}
  ${renderStackHtml(config, 'dark')}
</body>
</html>`;
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }

    if (urlPath.startsWith('/profile/cards/') && urlPath.endsWith('.svg')) {
      const fileName = path.basename(urlPath);
      const filePath = path.join(CARDS_DIR, fileName);
      const svg = await fs.readFile(filePath, 'utf8');
      res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8' });
      res.end(svg);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end(String(err));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Preview server running at http://127.0.0.1:${PORT}/`);
});
