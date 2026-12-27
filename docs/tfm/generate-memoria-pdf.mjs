#!/usr/bin/env node
/**
 * Genera Memoria_TFM_Behnoush.pdf a partir del Markdown de la memoria.
 * Los diagramas de clases se pintan como fichas HTML legibles en A4 apaisado.
 * El resto de diagramas Mermaid se renderizan en Chromium.
 *
 * Uso, desde la raíz del repositorio:
 *   node docs/tfm/generate-memoria-pdf.mjs
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const markdownPath = join(here, 'Memoria_TFM_Behnoush.md');
const pdfPath = join(here, 'Memoria_TFM_Behnoush.pdf');
const workDir = process.env.MEMORIA_PDF_WORKDIR || '/tmp/memoria-pdf-build';
const toolsRoot = process.env.MEMORIA_PDF_TOOLS || '/tmp/memoria-tools';
const chromePath = process.env.CHROME_PATH || ['/usr/bin/google-chrome', '/usr/local/bin/chrome', '/opt/google/chrome/chrome'].find((candidate) => existsSync(candidate));

if (!chromePath) {
  throw new Error('No encuentro Chrome/Chromium para imprimir el PDF.');
}

const require = createRequire(join(toolsRoot, 'package.json'));
const { marked } = require('marked');
const mermaidJs = resolve(toolsRoot, 'node_modules/mermaid/dist/mermaid.min.js');
if (!existsSync(mermaidJs)) {
  throw new Error(`Falta mermaid en ${toolsRoot}. Instala marked y mermaid ahí antes de generar el PDF.`);
}

mkdirSync(workDir, { recursive: true });

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function parseClassDiagram(code) {
  const classes = new Map();
  const relations = [];
  const lines = code.split('\n').map((line) => line.trim()).filter(Boolean);
  let current = null;
  for (const line of lines) {
    if (line === 'classDiagram' || line.startsWith('direction ')) continue;
    const classOpen = line.match(/^class\s+([A-Za-z0-9_]+)\s*\{$/);
    if (classOpen) {
      current = classOpen[1];
      if (!classes.has(current)) classes.set(current, { name: current, members: [] });
      continue;
    }
    if (line === '}') {
      current = null;
      continue;
    }
    if (current) {
      classes.get(current).members.push(line);
      continue;
    }
    const classOnly = line.match(/^class\s+([A-Za-z0-9_]+)$/);
    if (classOnly) {
      if (!classes.has(classOnly[1])) classes.set(classOnly[1], { name: classOnly[1], members: [] });
      continue;
    }
    const relation = line.match(/^([A-Za-z0-9_]+)\s+-->\s+([A-Za-z0-9_]+)(?:\s*:\s*(.+))?$/);
    if (relation) {
      relations.push({ from: relation[1], to: relation[2], label: relation[3] || '' });
    }
  }
  return { classes: [...classes.values()], relations };
}

function renderClassDiagram(code, title) {
  const { classes, relations } = parseClassDiagram(code);
  const cards = classes.map((item) => {
    const members = item.members.length
      ? `<ul>${item.members.map((member) => `<li>${escapeHtml(member)}</li>`).join('')}</ul>`
      : '';
    return `<article class="uml-card"><h3>${escapeHtml(item.name)}</h3>${members}</article>`;
  }).join('');
  const rels = relations.length
    ? `<div class="uml-rels"><strong>Relaciones</strong><ul>${relations.map((rel) => `<li><code>${escapeHtml(rel.from)}</code> → <code>${escapeHtml(rel.to)}</code>${rel.label ? ` · ${escapeHtml(rel.label)}` : ''}</li>`).join('')}</ul></div>`
    : '';
  return `<section class="diagram landscape uml-sheet"><h2>${escapeHtml(title)}</h2><div class="uml-grid">${cards}</div>${rels}</section>`;
}

const source = readFileSync(markdownPath, 'utf8');
const diagrams = [];
let classSheet = 0;
const classTitles = [
  'Diagrama de clases: relaciones',
  'Diagrama de clases: controladores y guardas',
  'Diagrama de clases: servicios',
  'Diagrama de clases: DAO y Prisma',
];

const prepared = source.replace(/<!-- landscape-diagram -->\s*```mermaid\n([\s\S]*?)```/g, (_match, code) => {
  const title = classTitles[classSheet] || `Diagrama de clases ${classSheet + 1}`;
  classSheet += 1;
  return `\n\n${renderClassDiagram(code.trim(), title)}\n\n`;
}).replace(/```mermaid\n([\s\S]*?)```/g, (_match, code) => {
  const index = diagrams.length;
  diagrams.push(code.trim());
  return `\n\n<div class="diagram" data-diagram="${index}"></div>\n\n`;
});

marked.setOptions({ gfm: true, breaks: false });
const body = marked.parse(prepared);

const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Memoria TFM — Benush Chocolatería</title>
  <style>
    @page { size: A4 portrait; margin: 16mm 15mm 18mm; }
    @page landscapeSheet { size: A4 landscape; margin: 10mm 12mm 12mm; }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; }
    body {
      font-family: "Liberation Serif", "Times New Roman", serif;
      font-size: 11pt;
      line-height: 1.45;
      color: #1c1917;
    }
    h1 { font-size: 22pt; margin: 0 0 8px; }
    h2 { font-size: 14.5pt; margin: 22px 0 8px; page-break-after: avoid; }
    h3 { font-size: 12.5pt; margin: 16px 0 6px; page-break-after: avoid; }
    p, li { orphans: 3; widows: 3; }
    blockquote {
      margin: 12px 0;
      padding: 8px 12px;
      border-left: 3px solid #a8a29e;
      background: #f5f5f4;
    }
    table { width: 100%; border-collapse: collapse; margin: 10px 0 14px; font-size: 9.5pt; }
    th, td { border: 1px solid #d6d3d1; padding: 5px 7px; vertical-align: top; text-align: left; }
    th { background: #f5f5f4; }
    code, pre { font-family: "Liberation Mono", "DejaVu Sans Mono", monospace; font-size: 8.6pt; }
    pre {
      background: #f5f5f4;
      border: 1px solid #e7e5e4;
      padding: 8px 10px;
      overflow: hidden;
      white-space: pre-wrap;
      page-break-inside: avoid;
    }
    a { color: inherit; text-decoration: none; }
    .diagram { margin: 12px 0 16px; page-break-inside: avoid; text-align: center; }
    .diagram svg { max-width: 100%; height: auto; }
    .uml-sheet {
      page: landscapeSheet;
      break-before: page;
      break-after: page;
      margin: 0;
    }
    .uml-sheet h2 { margin: 0 0 8px; font-size: 14pt; }
    .uml-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 7px;
    }
    .uml-card {
      border: 1.4px solid #44403c;
      background: #fff;
      padding: 5px 7px 6px;
      break-inside: avoid;
    }
    .uml-card h3 {
      margin: 0 0 4px;
      font-family: "Liberation Sans", Arial, sans-serif;
      font-size: 9.4pt;
      border-bottom: 1px solid #d6d3d1;
      padding-bottom: 2px;
    }
    .uml-card ul {
      margin: 0;
      padding: 0;
      list-style: none;
      font-family: "Liberation Mono", "DejaVu Sans Mono", monospace;
      font-size: 8.2pt;
      line-height: 1.32;
    }
    .uml-rels {
      margin-top: 8px;
      font-size: 8.4pt;
    }
    .uml-rels ul {
      columns: 2;
      margin: 4px 0 0;
      padding-left: 16px;
    }
    .uml-rels li { break-inside: avoid; }
  </style>
</head>
<body>
${body}
<script src="${pathToFileURL(mermaidJs).href}"></script>
<script>
  const diagrams = ${JSON.stringify(diagrams)};
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'loose',
    theme: 'base',
    themeVariables: {
      fontFamily: 'Liberation Sans, Arial, sans-serif',
      fontSize: '16px',
      primaryColor: '#fafaf9',
      primaryTextColor: '#1c1917',
      primaryBorderColor: '#44403c',
      lineColor: '#44403c'
    },
    flowchart: { useMaxWidth: true, htmlLabels: true },
    er: { useMaxWidth: true },
    sequence: { useMaxWidth: true }
  });
  (async () => {
    for (const [index, diagram] of diagrams.entries()) {
      const host = document.querySelector('[data-diagram="' + index + '"]');
      const rendered = await mermaid.render('memoriaDiagram' + index, diagram);
      host.innerHTML = rendered.svg;
    }
    document.documentElement.setAttribute('data-ready', 'true');
  })().catch((error) => {
    document.documentElement.setAttribute('data-error', String(error));
  });
</script>
</body>
</html>
`;

const htmlPath = join(workDir, 'memoria.html');
writeFileSync(htmlPath, html);

const printed = spawnSync(chromePath, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--allow-file-access-from-files',
  '--virtual-time-budget=30000',
  '--run-all-compositor-stages-before-draw',
  `--print-to-pdf=${pdfPath}`,
  '--no-pdf-header-footer',
  pathToFileURL(htmlPath).href,
], { encoding: 'utf8' });

if (printed.status !== 0) {
  throw new Error(printed.stderr || printed.stdout || 'Chrome no pudo imprimir el PDF');
}

console.log(`PDF generado: ${pdfPath}`);
