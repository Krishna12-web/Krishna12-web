import { renderIcon } from './icons.mjs';
import { buildSevenShades } from './avatar.mjs';
import {
  buildCardShell,
  escapeXml,
  shortHash,
  textToPixelGrid,
  wrapText,
} from './svg.mjs';

function seededRand(seed) {
  let x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

// 1. HEADER CARD (1280x420)
export async function renderHeaderCard({ config, avatarGrid, palette, mode }) {
  const width = 1280;
  const height = 420;
  const hSquares = palette.headerSquares || palette.squares;
  const shades = buildSevenShades(hSquares, mode);

  // Left: 40x40 portrait grid
  const pCell = 8;
  const pStep = 9;
  const pStartX = 30;
  const pStartY = 30;
  const avatarRects = [];

  for (let y = 0; y < avatarGrid.length; y++) {
    for (let x = 0; x < avatarGrid[y].length; x++) {
      const rawIdx = avatarGrid[y][x];
      const fill =
        rawIdx === 0
          ? hSquares[0]
          : shades[mode === 'light' ? rawIdx - 1 : 7 - rawIdx];
      const delay = ((x + y) * 0.022).toFixed(2);
      avatarRects.push(
        `<rect class="sq-pop" style="animation-delay:${delay}s" x="${pStartX + x * pStep}" y="${pStartY + y * pStep}" width="${pCell}" height="${pCell}" rx="2" fill="${fill}"/>`
      );
    }
  }

  // Right: 5x7 pixel font name on contribution grid
  const { grid: nameGrid, rows, cols } = textToPixelGrid(config.name, 1, 1);
  const availW = 800;
  const nStep = Math.floor(availW / cols);
  const nCell = Math.max(8, nStep - 3);
  const nStartX = 425;
  const nStartY = 34;

  const nameRects = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = nStartX + c * nStep;
      const y = nStartY + r * nStep;
      const rand = seededRand(r * 101 + c * 37);
      const bgLevel = rand < 0.55 ? 0 : rand < 0.85 ? 1 : 2;
      nameRects.push(
        `<rect x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="3" fill="${hSquares[bgLevel]}"/>`
      );

      if (nameGrid[r][c]) {
        const delay = (c * 0.035 + r * 0.015).toFixed(2);
        const sweepDelay = (c * 0.04).toFixed(2);
        nameRects.push(
          `<rect class="name-sq" style="animation-delay:${delay}s, ${sweepDelay}s" x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="3" fill="${hSquares[3]}"/>`
        );
      }
    }
  }

  const gridBottom = nStartY + rows * nStep;
  const roleLines = wrapText(config.role, 68);
  const roleY = gridBottom + 36;
  const roleText = roleLines
    .map(
      (line, i) =>
        `<text x="425" y="${roleY + i * 26}" font-size="16" font-weight="400" fill="${palette.text}">${escapeXml(line)}</text>`
    )
    .join('');

  const locY = roleY + roleLines.length * 26 + 22;
  const locBlock = `
    <g transform="translate(425, ${locY - 13})">
      <rect x="0" y="2" width="12" height="12" rx="2" fill="${hSquares[3]}"/>
      <rect x="3" y="5" width="6" height="6" rx="1" fill="${palette.card}"/>
      <text x="22" y="13" font-size="14" font-weight="700" fill="${palette.secondary}">${escapeXml(config.location)}  ·  @${escapeXml(config.username)}</text>
    </g>
  `;

  const extraCss = `
    .name-sq {
      transform-box: fill-box;
      transform-origin: center;
      animation:
        sqPop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite,
        nameSweep 12s ease-in-out infinite;
    }
    @keyframes nameSweep {
      0%, 20% { fill: ${hSquares[3]}; }
      28% { fill: ${hSquares[4]}; filter: brightness(1.18); }
      38%, 100% { fill: ${hSquares[3]}; filter: brightness(1); }
    }
  `;

  return buildCardShell({
    width,
    height,
    palette,
    textForFont: `${config.role} ${config.location} ${config.username}`,
    extraCss,
    ariaLabel: `${config.name} - ${config.role}`,
    body: `${avatarRects.join('')}${nameRects.join('')}${roleText}${locBlock}`,
  });
}

// 2. ABOUT CARD (git log --graph)
export async function renderAboutCard({ config, palette }) {
  const width = 1280;
  const rowGap = 24;
  const startY = 82;
  const commits = config.about.map((c) => ({
    ...c,
    hash: shortHash(`${c.type}:${c.message}`),
    lines: wrapText(`${c.type}: ${c.message}`, 96),
  }));

  let curY = startY;
  const commitPositions = commits.map((c) => {
    const y = curY;
    curY += c.lines.length * 22 + rowGap + 18;
    return y;
  });

  const height = Math.max(320, curY + 18);
  const lineX = 48;
  const firstY = commitPositions[0];
  const lastY = commitPositions[commitPositions.length - 1];
  const lineLen = Math.max(10, lastY - firstY);

  const itemsSvg = commits
    .map((c, idx) => {
      const y = commitPositions[idx];
      const delay = (idx * 0.32).toFixed(2);
      const isHead = idx === 0;
      const headBadge = isHead
        ? `<text x="158" y="${y + 4}" font-size="13" font-weight="700" fill="${palette.squares[3]}">(HEAD -&gt; main)</text>`
        : '';
      const dateX = isHead ? 298 : 158;
      const msgSvg = c.lines
        .map(
          (line, li) =>
            `<text x="78" y="${y + 28 + li * 22}" font-size="14" font-weight="400" fill="${palette.text}">${escapeXml(line)}</text>`
        )
        .join('');

      return `
        <g class="sq-pop" style="animation-delay:${delay}s">
          <rect x="${lineX - 8}" y="${y - 8}" width="16" height="16" rx="3" fill="${isHead ? palette.squares[3] : palette.squares[2]}" stroke="${palette.card}" stroke-width="2"/>
          <text x="78" y="${y + 4}" font-size="13" font-weight="700" fill="${palette.secondary}">${c.hash}</text>
          ${headBadge}
          <text x="${dateX}" y="${y + 4}" font-size="12.5" font-weight="400" fill="${palette.secondary}">${escapeXml(c.date)}</text>
          ${msgSvg}
        </g>
      `;
    })
    .join('');

  const extraCss = `
    .branch-line {
      stroke-dasharray: ${lineLen};
      stroke-dashoffset: 0;
      animation: drawLine 12s ease-in-out infinite;
    }
    @keyframes drawLine {
      0%, 58% { stroke-dashoffset: 0; }
      62%, 66% { stroke-dashoffset: ${lineLen}; }
      78%, 100% { stroke-dashoffset: 0; }
    }
  `;

  const header = `
    <rect x="28" y="24" width="12" height="12" rx="2" fill="${palette.squares[3]}"/>
    <text x="48" y="35" font-size="14" font-weight="700" fill="${palette.secondary}">git log --graph --oneline</text>
  `;

  const branchLine = `<line class="branch-line" x1="${lineX}" y1="${firstY}" x2="${lineX}" y2="${lastY}" stroke="${palette.squares[2]}" stroke-width="3" stroke-linecap="round"/>`;

  const textForFont =
    'git log --graph --oneline (HEAD -> main) ' +
    commits.map((c) => `${c.hash} ${c.date} ${c.lines.join(' ')}`).join(' ');

  return buildCardShell({
    width,
    height,
    palette,
    textForFont,
    extraCss,
    ariaLabel: 'About me git log',
    body: `${header}${branchLine}${itemsSvg}`,
  });
}

// 3. STACK CARD (8 square tiles per row)
export async function renderStackCard({ config, palette }) {
  const width = 1280;
  const cols = 8;
  const tileSize = 132;
  const gap = 20;
  const startX = Math.round((width - (cols * tileSize + (cols - 1) * gap)) / 2);
  const startY = 66;
  const rows = Math.ceil(config.stack.length / cols);
  const height = startY + rows * (tileSize + gap) + 14;

  const tiles = config.stack
    .map((name, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const x = startX + c * (tileSize + gap);
      const y = startY + r * (tileSize + gap);
      const delay = (idx * 0.08).toFixed(2);
      const shortName =
        name === 'Hugging Face Transformers'
          ? 'Transformers'
          : name === 'Jupyter Notebook'
            ? 'Jupyter'
            : name;

      const iconSvg = renderIcon(name, {
        x: x + (tileSize - 42) / 2,
        y: y + 26,
        size: 42,
        color: palette.squares[3],
      });

      return `
        <g class="sq-flip" style="animation-delay:${delay}s">
          <rect x="${x}" y="${y}" width="${tileSize}" height="${tileSize}" rx="10" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1.5"/>
          ${iconSvg}
          <text x="${x + tileSize / 2}" y="${y + 104}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${palette.text}">${escapeXml(shortName)}</text>
        </g>
      `;
    })
    .join('');

  const header = `
    <rect x="30" y="24" width="12" height="12" rx="2" fill="${palette.squares[3]}"/>
    <text x="50" y="35" font-size="14" font-weight="700" fill="${palette.secondary}">TECH STACK</text>
  `;

  const textForFont =
    'TECH STACK ' +
    config.stack
      .map((n) =>
        n === 'Hugging Face Transformers'
          ? 'Transformers'
          : n === 'Jupyter Notebook'
            ? 'Jupyter'
            : n
      )
      .join(' ');

  return buildCardShell({
    width,
    height,
    palette,
    textForFont,
    ariaLabel: 'Tech Stack',
    body: `${header}${tiles}`,
  });
}

// 4. STATS CARD (630x340)
export async function renderStatsCard({ data, palette }) {
  const width = 630;
  const height = 340;
  const items = [
    { label: 'Commits', value: data.stats.commits },
    { label: 'PRs', value: data.stats.prs },
    { label: 'Issues', value: data.stats.issues },
    { label: 'Stars', value: data.stats.stars },
    { label: 'Repos', value: data.stats.repos },
  ];

  const maxBlocks = 10;
  const maxRef = Math.max(100, ...items.map((i) => i.value));
  const colW = 104;
  const startX = 55;
  const baseY = 278;
  const blockW = 48;
  const blockH = 14;
  const blockGap = 4;

  const towers = items
    .map((item, idx) => {
      const cx = startX + idx * colW + blockW / 2;
      const bx = startX + idx * colW;
      const ratio = Math.log10(item.value + 1) / Math.log10(maxRef + 1);
      const blocks = Math.max(1, Math.min(maxBlocks, Math.round(ratio * maxBlocks)));

      const rects = [];
      for (let b = 0; b < blocks; b++) {
        const by = baseY - (b + 1) * (blockH + blockGap);
        const shadeIdx = Math.min(4, Math.floor((b / maxBlocks) * 4) + 1);
        const delay = (idx * 0.14 + b * 0.05).toFixed(2);
        rects.push(
          `<rect class="sq-drop" style="animation-delay:${delay}s" x="${bx}" y="${by}" width="${blockW}" height="${blockH}" rx="3" fill="${palette.squares[shadeIdx]}"/>`
        );
      }

      const topY = baseY - blocks * (blockH + blockGap) - 10;
      const numDelay = (idx * 0.14 + blocks * 0.05).toFixed(2);

      return `
        ${rects.join('')}
        <text class="sq-drop" style="animation-delay:${numDelay}s" x="${cx}" y="${topY}" text-anchor="middle" font-size="14" font-weight="700" fill="${palette.text}">${item.value}</text>
        <text x="${cx}" y="${baseY + 24}" text-anchor="middle" font-size="12.5" font-weight="400" fill="${palette.secondary}">${item.label}</text>
      `;
    })
    .join('');

  const header = `
    <rect x="28" y="24" width="12" height="12" rx="2" fill="${palette.squares[3]}"/>
    <text x="48" y="35" font-size="14" font-weight="700" fill="${palette.secondary}">GITHUB STATS</text>
  `;

  const textForFont =
    'GITHUB STATS ' + items.map((i) => `${i.label} ${i.value}`).join(' ');

  return buildCardShell({
    width,
    height,
    palette,
    textForFont,
    ariaLabel: 'GitHub Stats',
    sampleBadge: Boolean(data.isSample),
    body: `${header}${towers}`,
  });
}

// 5. LANGUAGES CARD (630x340, 10x10 grid = 100 squares)
export async function renderLanguagesCard({ data, palette }) {
  const width = 630;
  const height = 340;
  const totalSize = data.languages.reduce((s, l) => s + l.size, 0) || 1;
  const topLangs = data.languages.slice(0, 5);
  const otherSize = data.languages.slice(5).reduce((s, l) => s + l.size, 0);
  if (otherSize > 0) {
    topLangs.push({ name: 'Other', size: otherSize, color: palette.secondary });
  }

  // Allocate 100 squares proportionally
  const rawCounts = topLangs.map((l) => (l.size / totalSize) * 100);
  const counts = rawCounts.map((v) => Math.floor(v));
  let remainder = 100 - counts.reduce((a, b) => a + b, 0);
  const order = rawCounts
    .map((v, i) => ({ i, frac: v - counts[i] }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < remainder && k < order.length; k++) {
    counts[order[k].i] += 1;
  }

  // Map each language to a distinct shade/color from palette + accent
  const langColors = [
    palette.squares[4],
    palette.squares[3],
    palette.squares[2],
    palette.squares[1],
    palette.secondary,
    palette.squares[0],
  ];

  const cells = [];
  topLangs.forEach((l, li) => {
    for (let k = 0; k < counts[li]; k++) {
      cells.push(langColors[li] || palette.squares[2]);
    }
  });
  while (cells.length < 100) cells.push(palette.squares[0]);

  const gX = 32;
  const gY = 68;
  const cSize = 20;
  const cStep = 24;
  const gridRects = [];

  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const delay = (i * 0.016).toFixed(2);
    gridRects.push(
      `<rect class="sq-pop" style="animation-delay:${delay}s" x="${gX + c * cStep}" y="${gY + r * cStep}" width="${cSize}" height="${cSize}" rx="3" fill="${cells[i]}"/>`
    );
  }

  const legX = 308;
  const legY = 82;
  const legend = topLangs
    .map((l, idx) => {
      const pct = counts[idx];
      const y = legY + idx * 38;
      const color = langColors[idx] || palette.squares[2];
      return `
        <rect x="${legX}" y="${y}" width="16" height="16" rx="3" fill="${color}"/>
        <text x="${legX + 26}" y="${y + 13}" font-size="14" font-weight="700" fill="${palette.text}">${escapeXml(l.name)}</text>
        <text x="${width - 36}" y="${y + 13}" text-anchor="end" font-size="14" font-weight="400" fill="${palette.secondary}">${pct}%</text>
      `;
    })
    .join('');

  const header = `
    <rect x="28" y="24" width="12" height="12" rx="2" fill="${palette.squares[3]}"/>
    <text x="48" y="35" font-size="14" font-weight="700" fill="${palette.secondary}">LANGUAGES (1 SQ = 1%)</text>
  `;

  const textForFont =
    'LANGUAGES (1 SQ = 1%) ' +
    topLangs.map((l, idx) => `${l.name} ${counts[idx]}%`).join(' ');

  return buildCardShell({
    width,
    height,
    palette,
    textForFont,
    ariaLabel: 'Top Languages',
    sampleBadge: Boolean(data.isSample),
    body: `${header}${gridRects.join('')}${legend}`,
  });
}

// 6. STREAK CARD (1280x270)
export async function renderStreakCard({ data, palette }) {
  const width = 1280;
  const height = 270;
  const weeks = data.calendar.weeks.slice(-53);
  const longest = data.calendar.longestStreak;
  const current = data.calendar.currentStreak;

  const cell = 13;
  const step = 16;
  const startX = 30;
  const startY = 66;

  const maxCount = Math.max(1, ...weeks.flat().map((d) => d.count));
  const squaresSvg = [];
  let streakIdx = 0;

  weeks.forEach((week, wIdx) => {
    week.forEach((day, dIdx) => {
      const level =
        day.count === 0
          ? 0
          : Math.min(4, Math.ceil((day.count / maxCount) * 4));
      const x = startX + wIdx * step;
      const y = startY + dIdx * step;
      const inLongest =
        longest.startDate &&
        longest.endDate &&
        day.date >= longest.startDate &&
        day.date <= longest.endDate &&
        day.count > 0;

      if (inLongest) {
        const delay = (0.4 + streakIdx * 0.04).toFixed(2);
        streakIdx += 1;
        squaresSvg.push(
          `<rect class="streak-sq" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.5" fill="${palette.squares[4]}" stroke="${palette.text}" stroke-width="1"/>`
        );
      } else {
        const delay = (wIdx * 0.018).toFixed(2);
        squaresSvg.push(
          `<rect class="sq-pop" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.5" fill="${palette.squares[level]}"/>`
        );
      }
    });
  });

  const panelX = 910;
  const metrics = [
    {
      label: 'Total Contributions',
      value: `${data.calendar.totalContributions}`,
      dates: 'Past 12 months',
    },
    {
      label: 'Current Streak',
      value: `${current.count} days`,
      dates: current.startDate ? `${current.startDate} -> ${current.endDate}` : 'No active streak',
    },
    {
      label: 'Longest Streak',
      value: `${longest.count} days`,
      dates: longest.startDate ? `${longest.startDate} -> ${longest.endDate}` : 'N/A',
    },
  ];

  const metricsSvg = metrics
    .map((m, i) => {
      const y = 76 + i * 62;
      return `
        <rect x="${panelX}" y="${y - 12}" width="8" height="44" rx="2" fill="${i === 2 ? palette.squares[4] : palette.squares[2]}"/>
        <text x="${panelX + 20}" y="${y + 4}" font-size="12" font-weight="700" fill="${palette.secondary}">${escapeXml(m.label)}</text>
        <text x="${panelX + 20}" y="${y + 24}" font-size="18" font-weight="700" fill="${palette.text}">${escapeXml(m.value)}</text>
        <text x="${panelX + 145}" y="${y + 24}" font-size="11.5" font-weight="400" fill="${palette.secondary}">${escapeXml(m.dates)}</text>
      `;
    })
    .join('');

  const extraCss = `
    .streak-sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: streakGlow 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes streakGlow {
      0%, 58% { opacity: 1; transform: scale(1); fill: ${palette.squares[4]}; }
      62%, 66% { opacity: 0.25; transform: scale(0.55); fill: ${palette.squares[1]}; }
      74% { opacity: 1; transform: scale(1.22); fill: ${palette.squares[4]}; }
      79%, 100% { opacity: 1; transform: scale(1); fill: ${palette.squares[4]}; }
    }
  `;

  const header = `
    <rect x="28" y="24" width="12" height="12" rx="2" fill="${palette.squares[3]}"/>
    <text x="48" y="35" font-size="14" font-weight="700" fill="${palette.secondary}">CONTRIBUTION STREAK</text>
  `;

  const textForFont =
    'CONTRIBUTION STREAK ' +
    metrics.map((m) => `${m.label} ${m.value} ${m.dates}`).join(' ');

  return buildCardShell({
    width,
    height,
    palette,
    textForFont,
    extraCss,
    ariaLabel: 'Contribution Streak',
    sampleBadge: Boolean(data.isSample),
    body: `${header}${squaresSvg.join('')}${metricsSvg}`,
  });
}

// 7a. PROJECTS HEADING (1280x64)
export async function renderProjectsHeadingCard({ palette }) {
  const width = 1280;
  const height = 64;
  const squares = [0, 1, 2, 3, 4]
    .map(
      (i) =>
        `<rect class="sq-pop" style="animation-delay:${(i * 0.08).toFixed(2)}s" x="${width - 120 + i * 18}" y="25" width="12" height="12" rx="2" fill="${palette.squares[i]}"/>`
    )
    .join('');

  return buildCardShell({
    width,
    height,
    palette,
    textForFont: 'FEATURED PROJECTS',
    ariaLabel: 'Featured Projects',
    body: `
      <rect x="28" y="25" width="14" height="14" rx="3" fill="${palette.squares[3]}"/>
      <text x="52" y="37" font-size="15" font-weight="700" fill="${palette.text}">FEATURED PROJECTS</text>
      ${squares}
    `,
  });
}

// 7b. PROJECT CARD (630x200)
export async function renderProjectCard({ project, index, palette }) {
  const width = 630;
  const height = 200;
  const descLines = wrapText(project.description, 56).slice(0, 2);

  const tagsSvg = project.tags
    .slice(0, 3)
    .map((tag, ti) => {
      const tx = 28 + ti * 136;
      const delay = (index * 0.12 + ti * 0.08).toFixed(2);
      return `
        <g class="sq-pop" style="animation-delay:${delay}s">
          <rect x="${tx}" y="148" width="126" height="26" rx="5" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
          <text x="${tx + 63}" y="165" text-anchor="middle" font-size="11.5" font-weight="700" fill="${palette.secondary}">${escapeXml(tag)}</text>
        </g>
      `;
    })
    .join('');

  const body = `
    <rect class="sq-pop" style="animation-delay:${(index * 0.1).toFixed(2)}s" x="28" y="28" width="14" height="14" rx="3" fill="${palette.squares[3]}"/>
    <text x="52" y="40" font-size="18" font-weight="700" fill="${palette.text}">${escapeXml(project.name)}</text>
    <rect x="${width - 130}" y="26" width="10" height="10" rx="2" fill="${palette.squares[4]}"/>
    <text x="${width - 114}" y="35" font-size="12.5" font-weight="700" fill="${palette.secondary}">${escapeXml(project.language)}</text>
    ${descLines
      .map(
        (line, li) =>
          `<text x="28" y="${78 + li * 22}" font-size="13.5" font-weight="400" fill="${palette.secondary}">${escapeXml(line)}</text>`
      )
      .join('')}
    ${tagsSvg}
  `;

  return buildCardShell({
    width,
    height,
    palette,
    textForFont: `${project.name} ${project.language} ${descLines.join(' ')} ${project.tags.join(' ')}`,
    ariaLabel: `${project.name} repository`,
    body,
  });
}

// 8. LINK BUTTON CARD (296x88)
export async function renderLinkCard({ link, index, palette }) {
  const width = 296;
  const height = 88;
  const delay = (index * 0.1).toFixed(2);
  const iconSvg = renderIcon(link.icon || link.label, {
    x: 24,
    y: 26,
    size: 34,
    color: palette.squares[3],
  });

  const body = `
    <g class="sq-pop" style="animation-delay:${delay}s">
      ${iconSvg}
      <text x="72" y="41" font-size="16" font-weight="700" fill="${palette.text}">${escapeXml(link.label)}</text>
      <text x="72" y="61" font-size="11.5" font-weight="400" fill="${palette.secondary}">${escapeXml(link.sublabel)}</text>
      <rect x="${width - 26}" y="38" width="8" height="8" rx="2" fill="${palette.squares[2]}"/>
    </g>
  `;

  return buildCardShell({
    width,
    height,
    palette,
    textForFont: `${link.label} ${link.sublabel}`,
    ariaLabel: `${link.label} link`,
    body,
  });
}

// 9. FOOTER CARD (1280x88)
export async function renderFooterCard({ palette }) {
  const width = 1280;
  const height = 88;
  const bars = 28;
  const barX = 310;
  const barY = 36;
  const sqSize = 14;
  const sqStep = 18;

  const progress = Array.from({ length: bars }, (_, i) => {
    const delay = (i * 0.045).toFixed(2);
    const shade = Math.min(4, Math.floor((i / bars) * 4) + 1);
    return `<rect class="sq-pop" style="animation-delay:${delay}s" x="${barX + i * sqStep}" y="${barY}" width="${sqSize}" height="${sqSize}" rx="3" fill="${palette.squares[shade]}"/>`;
  }).join('');

  const doneDelay = (bars * 0.045 + 0.1).toFixed(2);
  const body = `
    <rect x="28" y="37" width="12" height="12" rx="2" fill="${palette.squares[3]}"/>
    <text x="50" y="48" font-size="15" font-weight="700" fill="${palette.text}">git push origin main</text>
    ${progress}
    <text class="sq-pop" style="animation-delay:${doneDelay}s" x="${width - 32}" y="48" text-anchor="end" font-size="14" font-weight="700" fill="${palette.squares[4]}">Everything up-to-date</text>
  `;

  return buildCardShell({
    width,
    height,
    palette,
    textForFont: 'git push origin main Everything up-to-date',
    ariaLabel: 'git push origin main - Everything up-to-date',
    body,
  });
}
