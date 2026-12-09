// Comprueba los artefactos ya construidos, no las fuentes.
//
// Existe porque una build puede salir en verde y entregar un paquete vacío,
// con las rutas del repositorio dentro, o con un service worker que precarga
// ficheros que no viajan. Todo eso se ve abriendo el artefacto, y eso es lo
// que hace este script: lo abre y cuenta lo que lleva dentro.
//
// Uso: node scripts/check-packages.mjs   (antes: node scripts/build-modalities.mjs)

import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { inflateRawSync, gunzipSync } from 'node:zlib';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const VERSION = readFileSync(join(ROOT, 'VERSION'), 'utf8').trim();
const PRODUCT = 'rootcause-chromeos-inspector';
const DIST = join(ROOT, 'dist');
const say = (line) => process.stdout.write(`${line}\n`);

assert.ok(existsSync(DIST), 'falta dist/. Ejecuta antes: node scripts/build-modalities.mjs');

/** Lee un ZIP y devuelve un Map nombre → { data, stored }. */
function readZip(path) {
  const buffer = readFileSync(path);
  let end = buffer.length - 22;
  while (end >= 0 && buffer.readUInt32LE(end) !== 0x06054b50) end -= 1;
  assert.ok(end >= 0, `no parece un ZIP: ${path}`);
  const count = buffer.readUInt16LE(end + 10);
  let offset = buffer.readUInt32LE(end + 16);
  const entries = new Map();
  for (let i = 0; i < count; i += 1) {
    const method = buffer.readUInt16LE(offset + 10);
    const csize = buffer.readUInt32LE(offset + 20);
    const nameLen = buffer.readUInt16LE(offset + 28);
    const extraLen = buffer.readUInt16LE(offset + 30);
    const commentLen = buffer.readUInt16LE(offset + 32);
    const local = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString('utf8', offset + 46, offset + 46 + nameLen);
    const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
    const body = buffer.subarray(start, start + csize);
    entries.set(name, { data: method === 0 ? Buffer.from(body) : inflateRawSync(body), stored: method === 0 });
    offset += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

/** Lee los miembros de un archivo AR (el envoltorio de un .deb). */
function readAr(path) {
  const buffer = readFileSync(path);
  assert.equal(buffer.subarray(0, 8).toString('ascii'), '!<arch>\n', 'firma ar inválida');
  const members = [];
  let pos = 8;
  while (pos + 60 <= buffer.length) {
    const name = buffer.toString('ascii', pos, pos + 16).trim();
    const size = Number(buffer.toString('ascii', pos + 48, pos + 58).trim());
    pos += 60;
    members.push({ name, data: buffer.subarray(pos, pos + size) });
    pos += size + (size % 2);
  }
  return members;
}

/** Nombres de un TAR ya descomprimido, con su modo. */
function readTarNames(gz) {
  const tar = gunzipSync(gz);
  const out = new Map();
  for (let pos = 0; pos + 512 <= tar.length; pos += 512) {
    const name = tar.toString('ascii', pos, pos + 100).replace(/\0.*$/, '');
    if (!name) continue;
    const size = parseInt(tar.toString('ascii', pos + 124, pos + 136).replace(/\0.*$/, '').trim(), 8) || 0;
    const mode = parseInt(tar.toString('ascii', pos + 100, pos + 108).replace(/\0.*$/, '').trim(), 8) || 0;
    out.set(name, { size, mode });
    pos += Math.ceil(size / 512) * 512;
  }
  return out;
}

const checked = [];
const check = (label, fn) => { fn(); checked.push(label); say(`  ok · ${label}`); };

// ─── Extensión MV3 ───────────────────────────────────────────────────────────
say('Extensión MV3');
const extension = readZip(join(DIST, `${PRODUCT}-extension-v${VERSION}.zip`));
check('el ZIP tiene el manifiesto en la raíz, no dentro de una carpeta', () => {
  assert.ok(extension.has('manifest.json'), 'manifest.json debe estar en la raíz del ZIP');
  assert.ok(extension.has('index.html') && extension.has('ui.mjs') && extension.has('host.mjs'));
});
check('la versión del manifiesto coincide con VERSION', () => {
  const manifest = JSON.parse(extension.get('manifest.json').data.toString('utf8'));
  assert.equal(manifest.version, VERSION);
  assert.deepEqual(manifest.permissions, ['system.cpu', 'system.memory', 'system.storage', 'storage']);
  assert.match(manifest.content_security_policy.extension_pages, /connect-src 'none'/);
});
check('el panel del ZIP es byte a byte el del repositorio', () => {
  assert.deepEqual(extension.get('ui.mjs').data, readFileSync(join(ROOT, 'extension', 'ui.mjs')));
});

// ─── PWA ─────────────────────────────────────────────────────────────────────
say('App web instalable (PWA)');
const pwa = readZip(join(DIST, `${PRODUCT}-pwa-v${VERSION}.zip`));
check('la página cierra la red con su propia CSP', () => {
  const html = pwa.get('index.html').data.toString('utf8');
  assert.match(html, /connect-src 'none'/);
  assert.match(html, /script-src 'self'/);
  assert.match(html, /manifest\.webmanifest/);
  assert.ok(!html.includes('<script>'), 'sin guiones en línea: romperían la CSP');
});
check('el service worker precarga exactamente los ficheros que viajan', () => {
  const sw = pwa.get('sw.js').data.toString('utf8');
  assert.ok(!sw.includes('__ASSETS__') && !sw.includes('__VERSION__'), 'plantilla sin sustituir');
  assert.ok(sw.includes(`-${VERSION}'`), 'la caché debe llevar la versión en el nombre');
  const list = JSON.parse(sw.slice(sw.indexOf('['), sw.indexOf(']') + 1));
  const inZip = [...pwa.keys()].filter((name) => name !== 'sw.js').sort();
  const precached = list.filter((entry) => entry !== './').map((entry) => entry.slice(2)).sort();
  assert.deepEqual(precached, inZip, 'la lista del service worker no coincide con el paquete');
});
check('el adaptador no mide y no arrastra rutas del repositorio', () => {
  const host = pwa.get('host.mjs').data.toString('utf8');
  assert.match(host, /capture: false/);
  assert.ok(!host.includes('extension/core/'), 'quedaron rutas del repositorio');
});
check('el manifiesto web declara icono, alcance y modo de ventana', () => {
  const manifest = JSON.parse(pwa.get('manifest.webmanifest').data.toString('utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.icons.length >= 2);
  for (const icon of manifest.icons) assert.ok(pwa.has(icon.src), `falta el icono ${icon.src}`);
  // Chrome no ofrece instalar una app web sin un icono de 192 px o mayor.
  const mayor = Math.max(...manifest.icons.map((icon) => Number(icon.sizes.split('x')[0])));
  assert.ok(mayor >= 192, `el icono mayor es de ${mayor} px; hacen falta 192 para poder instalarla`);
});

// ─── Crostini ────────────────────────────────────────────────────────────────
say('Paquete Linux para Crostini');
const deb = readAr(join(DIST, `${PRODUCT}-crostini-v${VERSION}.deb`));
check('el .deb tiene los tres miembros en el orden que exige dpkg', () => {
  assert.deepEqual(deb.map((m) => m.name), ['debian-binary', 'control.tar.gz', 'data.tar.gz']);
  assert.equal(deb[0].data.toString('ascii'), '2.0\n');
});
check('el control declara versión, arquitectura y el intérprete que hace falta', () => {
  const control = gunzipSync(deb[1].data).toString('utf8');
  assert.match(control, new RegExp(`^Version: ${VERSION}$`, 'm'));
  assert.match(control, /^Architecture: all$/m);
  assert.match(control, /^Depends: nodejs \(>= 18\)$/m);
  assert.match(control, /container-not-host/, 'el control debe declarar el alcance');
});
check('los ficheros instalados están completos y son ejecutables', () => {
  const data = readTarNames(deb[2].data);
  for (const need of [
    './usr/bin/rootcause-chromeos',
    `./opt/${PRODUCT}/cli.mjs`,
    `./opt/${PRODUCT}/host-procfs.mjs`,
    `./opt/${PRODUCT}/extension/core/snapshot.mjs`,
    `./opt/${PRODUCT}/extension/core/procfs.mjs`,
    `./opt/${PRODUCT}/LEEME.md`,
  ]) assert.ok(data.has(need), `falta ${need} en el .deb`);
  assert.equal(data.get('./usr/bin/rootcause-chromeos').mode, 0o755);
  assert.equal(data.get(`./opt/${PRODUCT}/cli.mjs`).mode, 0o755);
});
check('el .tar.gz lleva lo mismo que el .deb', () => {
  const loose = readTarNames(readFileSync(join(DIST, `${PRODUCT}-crostini-v${VERSION}.tar.gz`)));
  const packed = readTarNames(deb[2].data);
  assert.deepEqual([...loose.keys()].sort(), [...packed.keys()].sort());
});

// ─── Android ─────────────────────────────────────────────────────────────────
const apkPath = join(DIST, `${PRODUCT}-android-v${VERSION}.apk`);
if (existsSync(apkPath)) {
  say('App Android (APK)');
  const apk = readZip(apkPath);
  check('el APK trae código, recursos y el panel completo', () => {
    for (const need of ['classes.dex', 'resources.arsc', 'AndroidManifest.xml',
      'assets/index.html', 'assets/ui.mjs', 'assets/host.mjs', 'assets/core/snapshot.mjs']) {
      assert.ok(apk.has(need), `falta ${need} en el APK`);
    }
    assert.ok(apk.get('classes.dex').data.length > 1000, 'classes.dex sospechosamente vacío');
  });
  check('resources.arsc viaja sin comprimir, como exige Android desde API 30', () => {
    assert.equal(apk.get('resources.arsc').stored, true);
  });
  check('el adaptador mide el contenedor y no arrastra rutas del repositorio', () => {
    const host = apk.get('assets/host.mjs').data.toString('utf8');
    assert.match(host, /scope: SCOPE\.ANDROID/);
    assert.match(host, /capture: bridge !== null/);
    assert.ok(!host.includes('extension/core/'), 'quedaron rutas del repositorio');
    // El alcance literal vive en el núcleo, que también viaja en el APK.
    const config = apk.get('assets/core/config.mjs').data.toString('utf8');
    assert.match(config, /ANDROID: 'android-container-procfs'/);
  });
  check('el panel del APK es el mismo del repositorio, sin service worker', () => {
    assert.deepEqual(apk.get('assets/ui.mjs').data, readFileSync(join(ROOT, 'extension', 'ui.mjs')));
    const html = apk.get('assets/index.html').data.toString('utf8');
    assert.ok(!html.includes('register-sw'), 'el APK no debe registrar service worker');
  });
} else {
  say('App Android (APK): no está en dist/ — se omite (ejecuta scripts/build-apk.mjs)');
}

// ─── Sumas ───────────────────────────────────────────────────────────────────
say('Sumas publicadas');
check('cada suma de SHA256SUMS.txt corresponde al fichero entregado', () => {
  const lines = readFileSync(join(DIST, 'SHA256SUMS.txt'), 'utf8').trim().split('\n');
  assert.ok(lines.length >= 4, 'faltan artefactos en SHA256SUMS.txt');
  for (const line of lines) {
    const [expected, name] = line.split('  ');
    const path = join(DIST, name);
    assert.ok(existsSync(path), `SHA256SUMS.txt nombra un fichero que no está: ${name}`);
    assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'), expected, name);
  }
});
check('no hay artefactos entregados fuera de las sumas', () => {
  const sums = new Set(readFileSync(join(DIST, 'SHA256SUMS.txt'), 'utf8').trim()
    .split('\n').map((line) => line.split('  ')[1]));
  const loose = readdirSync(DIST)
    .filter((name) => statSync(join(DIST, name)).isFile() && name !== 'SHA256SUMS.txt');
  for (const name of loose) assert.ok(sums.has(name), `${name} se entrega sin suma publicada`);
});

say('');
say(`${checked.length} comprobaciones sobre los artefactos construidos. No es una auditoría de seguridad.`);
