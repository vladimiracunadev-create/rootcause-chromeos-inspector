// Construye los artefactos de todas las modalidades en `dist/`.
//
//   dist/rootcause-chromeos-inspector-extension-v<V>.zip   extensión MV3
//   dist/rootcause-chromeos-inspector-pwa-v<V>.zip          app web instalable
//   dist/rootcause-chromeos-inspector-crostini-v<V>.deb     paquete Debian
//   dist/rootcause-chromeos-inspector-crostini-v<V>.tar.gz  el mismo, sin dpkg
//   dist/android/                                           árbol para el APK
//
// El APK lo arma `scripts/build-apk.mjs`, que necesita el SDK de Android; este
// script deja preparado su árbol de assets para que aquella parte sea mecánica.
//
// Determinista: fechas fijas, entradas ordenadas y ninguna lectura de red.

import {
  cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { join, posix, relative, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { ar, targz, zip } from './lib/archive.mjs';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const VERSION = readFileSync(join(ROOT, 'VERSION'), 'utf8').trim();
const PRODUCT = 'rootcause-chromeos-inspector';
const DIST = join(ROOT, 'dist');

const say = (line) => process.stdout.write(`${line}\n`);
const slash = (path) => path.split(sep).join(posix.sep);

function walk(dir, prefix = '') {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    const as = prefix ? `${prefix}/${name}` : name;
    return statSync(path).isDirectory() ? walk(path, as) : [{ name: as, path }];
  });
}

const read = (...parts) => readFileSync(join(ROOT, ...parts));

/**
 * Adaptador de anfitrión listo para empaquetar.
 *
 * En el repositorio los adaptadores importan el núcleo por su ruta real
 * (`../../extension/core/…`) para que las pruebas y los linters los resuelvan.
 * Dentro de un paquete, `core/` queda al lado del propio adaptador, así que la
 * ruta se reescribe aquí. Si el fichero no tenía ninguna de esas importaciones
 * la build se detiene: querría decir que el adaptador cambió de forma y que
 * esta reescritura ya no describe la verdad.
 */
function hostModule(...parts) {
  const source = read(...parts).toString('utf8');
  const RELATIVE = /from '(?:\.\.\/)+extension\/core\//g;
  const rewritten = source.replace(RELATIVE, "from './core/");
  const imports = (source.match(/^import /gm) ?? []).length;
  if (imports > 0 && source.includes('extension/core/') && rewritten === source) {
    throw new Error(`no se pudo reescribir el núcleo en ${parts.join('/')}`);
  }
  if (rewritten.includes('extension/core/')) {
    throw new Error(`quedaron rutas del repositorio en ${parts.join('/')}`);
  }
  return Buffer.from(rewritten, 'utf8');
}


/** Ficheros del panel compartidos por todas las modalidades. */
function panelFiles() {
  const files = [
    { name: 'ui.mjs', data: read('extension', 'ui.mjs') },
    { name: 'style.css', data: read('extension', 'style.css') },
  ];
  for (const entry of walk(join(ROOT, 'extension', 'core'), 'core')) {
    files.push({ name: slash(entry.name), data: readFileSync(entry.path) });
  }
  for (const entry of walk(join(ROOT, 'extension', 'icons'), 'icons')) {
    files.push({ name: slash(entry.name), data: readFileSync(entry.path) });
  }
  return files;
}

/** index.html del panel, con las piezas propias de cada modalidad. */
function indexHtml({ csp = null, head = '', body = '' } = {}) {
  let html = read('extension', 'index.html').toString('utf8');
  if (csp) {
    html = html.replace('<meta charset="utf-8">',
      `<meta charset="utf-8">\n  <meta http-equiv="Content-Security-Policy" content="${csp}">`);
  }
  if (head) html = html.replace('</head>', `${head}</head>`);
  if (body) html = html.replace('</body>', `${body}</body>`);
  return Buffer.from(html, 'utf8');
}

// ─── Extensión MV3 ───────────────────────────────────────────────────────────
function buildExtension() {
  const entries = walk(join(ROOT, 'extension')).map((entry) => ({
    name: slash(entry.name), data: readFileSync(entry.path),
  }));
  return { name: `${PRODUCT}-extension-v${VERSION}.zip`, data: zip(entries) };
}

// ─── PWA instalable ──────────────────────────────────────────────────────────
const PWA_CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self'",
  "img-src 'self' data:", "connect-src 'none'", "object-src 'none'",
  "worker-src 'self'", "base-uri 'none'", "form-action 'none'",
].join('; ');

function buildPwa() {
  const files = [
    ...panelFiles(),
    { name: 'host.mjs', data: hostModule('packages', 'pwa', 'host.mjs') },
    { name: 'manifest.webmanifest', data: read('packages', 'pwa', 'manifest.webmanifest') },
    {
      name: 'register-sw.js',
      data: Buffer.from(
        '// Registro del service worker. En un fichero aparte para que la CSP de\n'
        + "// la página pueda seguir siendo `script-src 'self'`, sin guion en línea.\n"
        + "if ('serviceWorker' in navigator) {\n"
        + "  addEventListener('load', () => {\n"
        + "    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {\n"
        + '      // Sin service worker la app sigue funcionando, pero no sin conexión.\n'
        + '    });\n'
        + '  });\n'
        + '}\n', 'utf8'),
    },
    {
      name: 'index.html',
      data: indexHtml({
        csp: PWA_CSP,
        head: '  <link rel="manifest" href="manifest.webmanifest">\n'
          + '  <meta name="theme-color" content="#0a66a8">\n',
        body: '  <script src="register-sw.js"></script>\n',
      }),
    },
  ];

  // El service worker precarga exactamente esta lista y nada más.
  const assets = ['./', ...files.map((file) => `./${file.name}`).sort()];
  const sw = read('packages', 'pwa', 'sw.js').toString('utf8')
    .replace('__VERSION__', VERSION)
    .replace('__ASSETS__', JSON.stringify(assets, null, 2));
  files.push({ name: 'sw.js', data: Buffer.from(sw, 'utf8') });

  const dir = join(DIST, 'pwa');
  // Si algo tiene el directorio abierto (un servidor local, por ejemplo), se
  // sobreescriben los ficheros en lugar de abortar la build entera.
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch (error) {
    say(`  aviso: no se pudo vaciar ${dir} (${error.code}); se sobreescribe`);
  }
  for (const file of files) {
    const target = join(dir, ...file.name.split('/'));
    mkdirSync(join(target, '..'), { recursive: true });
    writeFileSync(target, file.data);
  }
  say(`  pwa: ${files.length} ficheros en dist/pwa (servible tal cual)`);
  return { name: `${PRODUCT}-pwa-v${VERSION}.zip`, data: zip(files) };
}

// ─── Crostini: .deb y .tar.gz ────────────────────────────────────────────────
const LAUNCHER = `#!/bin/sh
# Lanzador de la modalidad Crostini. Node sólo se usa como intérprete: el
# programa no instala ni descarga nada.
set -e
exec node /opt/${PRODUCT}/cli.mjs "$@"
`;

function crostiniPayload() {
  const prefix = `opt/${PRODUCT}`;
  const files = [
    { name: `${prefix}/cli.mjs`, data: read('packages', 'crostini', 'cli.mjs'), mode: 0o755 },
    { name: `${prefix}/host-procfs.mjs`, data: read('packages', 'crostini', 'host-procfs.mjs') },
    { name: `${prefix}/LICENSE`, data: read('LICENSE') },
    { name: `${prefix}/LEEME.md`, data: read('packages', 'crostini', 'LEEME.md') },
    { name: 'usr/bin/rootcause-chromeos', data: Buffer.from(LAUNCHER, 'utf8'), mode: 0o755 },
  ];
  // El motor viaja completo: la CLI usa el mismo núcleo que la extensión.
  for (const entry of walk(join(ROOT, 'extension', 'core'), `${prefix}/extension/core`)) {
    files.push({ name: slash(entry.name), data: readFileSync(entry.path) });
  }
  return files;
}

function buildCrostini() {
  const payload = crostiniPayload();
  const dirs = [...new Set(payload.flatMap((file) => {
    const parts = file.name.split('/').slice(0, -1);
    return parts.map((_, i) => parts.slice(0, i + 1).join('/'));
  }))].sort();

  const data = targz([
    ...dirs.map((name) => ({ name: `./${name}`, dir: true })),
    ...payload.map((file) => ({ ...file, name: `./${file.name}` })),
  ]);

  const installedKb = Math.max(1, Math.ceil(
    payload.reduce((acc, file) => acc + file.data.length, 0) / 1024,
  ));

  const control = `Package: ${PRODUCT}
Version: ${VERSION}
Section: utils
Priority: optional
Architecture: all
Depends: nodejs (>= 18)
Installed-Size: ${installedKb}
Maintainer: Vladimir Acuna <vladimiracunadev-create@users.noreply.github.com>
Homepage: https://github.com/vladimiracunadev-create/${PRODUCT}
Description: Sensor forense local del contenedor Linux de ChromeOS
 Mide el contenedor Crostini -CPU, memoria y capacidad- y verifica la huella
 SHA-256 de informes exportados por cualquier modalidad del producto.
 .
 ALCANCE: Crostini esta aislado del ChromeOS anfitrion y esta modalidad NO
 puede medirlo. Cada informe sale firmado con el hallazgo container-not-host.
 Para medir el Chromebook hay que usar la extension MV3.
 .
 Sin red, sin telemetria y sin dependencias mas alla del interprete de Node.
`;

  const deb = ar([
    { name: 'debian-binary', data: '2.0\n' },
    {
      name: 'control.tar.gz',
      data: targz([
        { name: './', dir: true },
        { name: './control', data: control },
      ]),
    },
    { name: 'data.tar.gz', data },
  ]);

  return [
    { name: `${PRODUCT}-crostini-v${VERSION}.deb`, data: deb },
    { name: `${PRODUCT}-crostini-v${VERSION}.tar.gz`, data },
  ];
}

// ─── Árbol del APK ───────────────────────────────────────────────────────────
function buildAndroidTree() {
  const dir = join(DIST, 'android');
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch (error) {
    say(`  aviso: no se pudo vaciar ${dir} (${error.code}); se sobreescribe`);
  }
  const assets = [
    ...panelFiles(),
    { name: 'host.mjs', data: hostModule('packages', 'android', 'host-android.mjs') },
    { name: 'index.html', data: indexHtml() },
  ];
  for (const file of assets) {
    const target = join(dir, 'assets', ...file.name.split('/'));
    mkdirSync(join(target, '..'), { recursive: true });
    writeFileSync(target, file.data);
  }
  cpSync(join(ROOT, 'packages', 'android', 'AndroidManifest.xml'), join(dir, 'AndroidManifest.xml'));
  cpSync(join(ROOT, 'packages', 'android', 'res'), join(dir, 'res'), { recursive: true });
  cpSync(join(ROOT, 'packages', 'android', 'java'), join(dir, 'java'), { recursive: true });
  // El icono del lanzador reutiliza el del producto, sin generar otro juego.
  for (const [density, source] of [['mdpi', 'icon48.png'], ['xhdpi', 'icon128.png'], ['xxxhdpi', 'icon192.png']]) {
    const target = join(dir, 'res', `mipmap-${density}`, 'ic_launcher.png');
    mkdirSync(join(target, '..'), { recursive: true });
    cpSync(join(ROOT, 'extension', 'icons', source), target);
  }
  say(`  android: árbol listo en dist/android (${assets.length} assets)`);
}

// ─── Orquestación ────────────────────────────────────────────────────────────
mkdirSync(DIST, { recursive: true });
say(`Construyendo las modalidades de ${PRODUCT} v${VERSION}`);

const artifacts = [buildExtension(), buildPwa(), ...buildCrostini()];
buildAndroidTree();

const lines = [];
for (const artifact of artifacts) {
  const target = join(DIST, artifact.name);
  writeFileSync(target, artifact.data);
  const sum = createHash('sha256').update(artifact.data).digest('hex');
  lines.push(`${sum}  ${artifact.name}`);
  say(`  ${artifact.name} · ${artifact.data.length} B`);
}
// Las sumas de artefactos que esta build NO rehace —el APK, el ZIP del código
// fuente— se conservan si su fichero sigue entregado. Reescribir la lista
// entera dejaría fuera de SHA256SUMS.txt un fichero que sí se publica.
const sumsPath = join(DIST, 'SHA256SUMS.txt');
const mine = new Set(artifacts.map((artifact) => artifact.name));
const kept = existsSync(sumsPath)
  ? readFileSync(sumsPath, 'utf8').split('\n').filter((line) => {
    const name = line.split('  ')[1];
    return name && !mine.has(name) && existsSync(join(DIST, name));
  })
  : [];
const all = [...lines, ...kept].sort();
writeFileSync(sumsPath, `${all.join('\n')}\n`, 'utf8');
say(`Sumas en dist/SHA256SUMS.txt (${all.length} artefactos, ${kept.length} conservados de una build anterior)`);
say(`Listo. Relativo a ${relative(process.cwd(), DIST) || DIST}`);
