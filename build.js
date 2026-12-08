// build.js — Ensambla los archivos fuente (css/*.css, js/*.js) en un único
// DashboardPersonal.html portátil, igual que el que ya usas hoy.
//
// Uso:
//   node build.js
//
// No necesita instalar nada (solo Node.js, sin dependencias npm).

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const OUTPUT_FILE = path.join(ROOT, 'public', 'DashboardPersonal.html');

function read(relPath) {
  return fs.readFileSync(path.join(ROOT, 'src', relPath), 'utf-8');
}

function readDirSorted(relDir) {
  const dir = path.join(ROOT, 'src', relDir);
  return fs.readdirSync(dir)
    .filter(f => f.endsWith('.css') || f.endsWith('.js'))
    .sort() // el prefijo numérico (00-, 01-, 02-...) fija el orden de carga
    .map(f => fs.readFileSync(path.join(dir, f), 'utf-8'));
}

// Herramientas independientes (src/embeds/*.html): se incrustan tal cual, en base64,
// y el dashboard las carga en un iframe aislado la primera vez que se abren.
// Así no hay ningún riesgo de choque de nombres de funciones/estilos con el dashboard,
// ni hace falta escapar nada dentro del código de cada herramienta.
function buildEmbeddedToolsJs() {
  const dir = path.join(ROOT, 'src', 'embeds');
  if (!fs.existsSync(dir)) return '';
  const entries = fs.readdirSync(dir)
    .filter(f => f.endsWith('.html'))
    .sort()
    .map(f => {
      const key = path.basename(f, '.html');
      const b64 = fs.readFileSync(path.join(dir, f)).toString('base64');
      return `    ${JSON.stringify(key)}: ${JSON.stringify(b64)}`;
    });
  return '  /* Herramientas embebidas (generado automáticamente por build.js desde src/embeds/) */\n' +
         '  const EMBEDDED_TOOLS_B64 = {\n' + entries.join(',\n') + '\n  };\n';
}

function build() {
  const headTop = read('template-head-top.html');
  const bodyTemplate = read('template-body.html');
  const tail = read('template-tail.html');

  const cssParts = readDirSorted('css');
  const jsParts = readDirSorted('js');

  // Cada pieza ya conserva su propio salto de línea final tal cual estaba en el
  // archivo original, así que se concatenan directamente (sin separador extra)
  // para reproducir exactamente el mismo formato.
  const output =
    headTop +
    '  <style>\n' +
    cssParts.join('') +
    '  </style>\n' +
    bodyTemplate +
    '<script>\n' +
    buildEmbeddedToolsJs() +
    jsParts.join('') +
    '</script>\n' +
    tail;

  fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
  fs.writeFileSync(OUTPUT_FILE, output, 'utf-8');

  const sizeKB = (Buffer.byteLength(output, 'utf-8') / 1024).toFixed(1);
  console.log(`✅ Construido: ${OUTPUT_FILE} (${sizeKB} KB)`);
  console.log(`   ${cssParts.length} archivo(s) CSS + ${jsParts.length} archivo(s) JS combinados.`);
}

build();
