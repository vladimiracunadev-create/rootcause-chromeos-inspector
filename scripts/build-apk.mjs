// Construye y firma el APK de la modalidad Android, sin Gradle y sin una sola
// dependencia: aapt2 → javac → d8 → ZIP → zipalign → apksigner.
//
// Requisitos: el SDK de Android (build-tools y una plataforma) y un JDK con
// javac y keytool. Se descubren por variables de entorno o en las rutas
// habituales; si falta algo, el script dice exactamente qué.
//
// La clave de firma NO vive en el repositorio. Se genera una vez en
// ~/.rootcause/ y ahí se queda; el script imprime la huella del certificado
// para que pueda publicarse junto al artefacto.
//
// Uso: node scripts/build-apk.mjs   (antes: node scripts/build-modalities.mjs)

import { execFileSync } from 'node:child_process';
import {
  chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { homedir, platform } from 'node:os';
import { join, posix, sep } from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';
import { zip } from './lib/archive.mjs';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const VERSION = readFileSync(join(ROOT, 'VERSION'), 'utf8').trim();
const PRODUCT = 'rootcause-chromeos-inspector';
const DIST = join(ROOT, 'dist');
const WORK = join(DIST, 'android');
const WIN = platform() === 'win32';

const say = (line = '') => process.stdout.write(`${line}\n`);
const fail = (message) => { throw new Error(message); };
const slash = (path) => path.split(sep).join(posix.sep);

function walk(dir, prefix = '') {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    const as = prefix ? `${prefix}/${name}` : name;
    return statSync(path).isDirectory() ? walk(path, as) : [{ name: as, path }];
  });
}

/** Ejecuta una herramienta; en Windows los `.bat` van por cmd. */
function run(binary, args, label) {
  try {
    const isBat = binary.toLowerCase().endsWith('.bat');
    const result = isBat
      ? execFileSync(process.env.COMSPEC ?? 'cmd.exe', ['/c', binary, ...args], { encoding: 'utf8' })
      : execFileSync(binary, args, { encoding: 'utf8' });
    return result ?? '';
  } catch (error) {
    const detail = [error.stdout, error.stderr].filter(Boolean).join('\n').trim();
    fail(`${label} falló${detail ? `:\n${detail}` : ` (${error.message})`}`);
    return '';
  }
}

const exe = (name) => (WIN ? `${name}.exe` : name);
const bat = (name) => (WIN ? `${name}.bat` : name);

/** Versión más alta de una carpeta con nombres tipo `36.1.0` o `android-36`. */
function highest(dir, test) {
  if (!existsSync(dir)) return null;
  const candidates = readdirSync(dir)
    .map((name) => ({ name, path: join(dir, name) }))
    .filter((candidate) => test(candidate.path))
    .sort((a, b) => {
      const key = (text) => text.replace(/[^0-9.]/g, '').split('.').map(Number);
      const [x, y] = [key(a.name), key(b.name)];
      for (let i = 0; i < Math.max(x.length, y.length); i += 1) {
        const diff = (x[i] ?? 0) - (y[i] ?? 0);
        if (diff !== 0) return diff;
      }
      return 0;
    });
  return candidates.at(-1) ?? null;
}

function findSdk() {
  const roots = [
    process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT,
    join(homedir(), 'AppData', 'Local', 'Android', 'Sdk'),
    join(homedir(), 'Android', 'Sdk'),
    join(homedir(), 'Library', 'Android', 'sdk'),
    '/usr/lib/android-sdk',
  ].filter(Boolean);
  const root = roots.find((path) => existsSync(join(path, 'build-tools')));
  if (!root) {
    fail('no se encontró el SDK de Android. Define ANDROID_HOME y vuelve a intentarlo.');
  }
  // `aapt2` de dos versiones distintas de build-tools produce bytes distintos
  // para el mismo proyecto. Para reproducir un APK concreto hay que fijar la
  // misma versión que lo construyó: ROOTCAUSE_ANDROID_BUILD_TOOLS=37.0.0
  const pinned = process.env.ROOTCAUSE_ANDROID_BUILD_TOOLS;
  const toolsDir = join(root, 'build-tools');
  const tools = pinned
    ? { name: pinned, path: join(toolsDir, pinned) }
    : highest(toolsDir, (path) => existsSync(join(path, exe('aapt2'))));
  if (!tools || !existsSync(join(tools.path, exe('aapt2')))) {
    fail(pinned
      ? `el SDK en ${root} no tiene build-tools ${pinned} (lo pide ROOTCAUSE_ANDROID_BUILD_TOOLS)`
      : `el SDK en ${root} no tiene build-tools con aapt2`);
  }
  const platforms = highest(join(root, 'platforms'), (path) => existsSync(join(path, 'android.jar')));
  if (!platforms) fail(`el SDK en ${root} no tiene ninguna plataforma con android.jar`);
  return {
    root,
    buildTools: tools.name,
    aapt2: join(tools.path, exe('aapt2')),
    d8: join(tools.path, bat('d8')),
    zipalign: join(tools.path, exe('zipalign')),
    apksigner: join(tools.path, bat('apksigner')),
    androidJar: join(platforms.path, 'android.jar'),
    platform: platforms.name,
  };
}

function findJdk() {
  const roots = [process.env.JAVA_HOME, ...(WIN ? readJavaDirs() : ['/usr/lib/jvm'])]
    .filter(Boolean);
  for (const root of roots) {
    if (existsSync(join(root, 'bin', exe('javac')))) return join(root, 'bin');
    const nested = highest(root, (path) => existsSync(join(path, 'bin', exe('javac'))));
    if (nested) return join(nested.path, 'bin');
  }
  fail('no se encontró un JDK con javac. Define JAVA_HOME y vuelve a intentarlo.');
  return '';
}

function readJavaDirs() {
  const bases = ['C:/Program Files/Java', 'C:/Program Files/Eclipse Adoptium', 'C:/Program Files/Microsoft'];
  return bases.filter((base) => existsSync(base));
}

/**
 * Clave de firma del usuario, fuera del repositorio.
 * Se crea una sola vez. La contraseña se guarda junto al almacén y nunca se
 * imprime; hay que respaldar las dos cosas o los futuros APK no podrán
 * actualizar al instalado.
 */
function signingKey(jdkBin) {
  const dir = join(homedir(), '.rootcause');
  const store = join(dir, 'android-release.jks');
  const passFile = join(dir, 'android-release.pass');
  if (existsSync(store) && existsSync(passFile)) return { store, passFile, created: false };

  mkdirSync(dir, { recursive: true });
  const password = randomBytes(24).toString('base64url');
  // apksigner lee una LÍNEA del fichero: el salto final es obligatorio.
  writeFileSync(passFile, `${password}
`, { encoding: 'utf8', mode: 0o600 });
  try { chmodSync(passFile, 0o600); } catch (error) { /* Windows no aplica modos POSIX */ }
  run(join(jdkBin, exe('keytool')), [
    '-genkeypair', '-keystore', store, '-alias', 'rootcause',
    '-keyalg', 'RSA', '-keysize', '4096', '-validity', '10950',
    '-storepass', password, '-keypass', password,
    '-dname', 'CN=RootCause ChromeOS Inspector, OU=RootCause, O=vladimiracunadev-create, C=CL',
  ], 'keytool -genkeypair');
  return { store, passFile, created: true };
}

// ─── Pipeline ────────────────────────────────────────────────────────────────
if (!existsSync(join(WORK, 'assets', 'index.html'))) {
  fail('falta dist/android. Ejecuta antes: node scripts/build-modalities.mjs');
}

const sdk = findSdk();
const jdkBin = findJdk();
say(`SDK      : ${sdk.root}`);
say(`           build-tools ${sdk.buildTools} · ${sdk.platform}`);
say('           (los bytes del APK dependen de esta versión; la firma, no)');
say(`JDK      : ${jdkBin}`);

const resZip = join(WORK, 'res.zip');
const baseApk = join(WORK, 'app-base.apk');
const gen = join(WORK, 'gen');
const classes = join(WORK, 'classes');
const dex = join(WORK, 'dex');
for (const path of [resZip, baseApk, gen, classes, dex]) rmSync(path, { recursive: true, force: true });
mkdirSync(classes, { recursive: true });
mkdirSync(dex, { recursive: true });

// 1 · Recursos.
run(sdk.aapt2, ['compile', '--dir', join(WORK, 'res'), '-o', resZip], 'aapt2 compile');

// 2 · Tabla de recursos, manifiesto y assets.
//     El código de versión sale de VERSION: 0.2.0 → 20000 + 200 + 0.
const [major, minor, patch] = VERSION.split('.').map(Number);
const versionCode = major * 10000 + minor * 100 + patch;
run(sdk.aapt2, [
  'link', '-o', baseApk, '-I', sdk.androidJar,
  '--manifest', join(WORK, 'AndroidManifest.xml'),
  '--java', gen, '-A', join(WORK, 'assets'),
  '--min-sdk-version', '24', '--target-sdk-version', '34',
  '--version-code', String(versionCode), '--version-name', VERSION,
  resZip,
], 'aapt2 link');

// 3 · Java del proyecto más el R.java generado.
const sources = [...walk(join(WORK, 'java')), ...walk(gen)]
  .filter((entry) => entry.name.endsWith('.java')).map((entry) => entry.path);
if (sources.length === 0) fail('no hay fuentes Java que compilar');
run(join(jdkBin, exe('javac')), [
  '--release', '11', '-nowarn', '-encoding', 'UTF-8',
  '-cp', sdk.androidJar, '-d', classes, ...sources,
], 'javac');

// 4 · Dex.
const classFiles = walk(classes).filter((entry) => entry.name.endsWith('.class')).map((e) => e.path);
run(sdk.d8, ['--lib', sdk.androidJar, '--min-api', '24', '--release', '--output', dex, ...classFiles], 'd8');

// 5 · APK sin firmar: lo que produjo aapt2 más classes.dex.
//     `resources.arsc` viaja SIN comprimir, como exige Android desde API 30.
const unsigned = join(WORK, 'app-unsigned.apk');
const entries = [
  ...readApkEntries(baseApk),
  { name: 'classes.dex', data: readFileSync(join(dex, 'classes.dex')) },
];
writeFileSync(unsigned, zip(entries));
say(`APK sin firmar: ${entries.length} entradas`);

// 6 · Alineado y firmado.
const aligned = join(WORK, 'app-aligned.apk');
rmSync(aligned, { force: true });
run(sdk.zipalign, ['-f', '-p', '4', unsigned, aligned], 'zipalign');

const key = signingKey(jdkBin);
if (key.created) {
  say('');
  say('Se creó una clave de firma nueva:');
  say(`  almacén     : ${key.store}`);
  say(`  contraseña  : ${key.passFile}`);
  say('  RESPALDA LOS DOS FICHEROS. Sin ellos, un APK futuro no podrá');
  say('  actualizar al instalado: habría que desinstalarlo primero.');
  say('');
}

const name = `${PRODUCT}-android-v${VERSION}.apk`;
const target = join(DIST, name);
run(sdk.apksigner, [
  'sign', '--ks', key.store, '--ks-key-alias', 'rootcause',
  // Sin --key-pass a propósito: con un único fichero, apksigner leería la
  // SEGUNDA línea para la clave y fallaría. La clave usa la del almacén.
  '--ks-pass', `file:${key.passFile}`,
  // minSdk 24: la firma v1 (JAR) no la verifica ninguna versión soportada, y
  // dejarla puesta sólo añade bloques que nadie comprueba.
  '--v1-signing-enabled', 'false',
  '--v2-signing-enabled', 'true', '--v3-signing-enabled', 'true',
  // v4 escribe un .idsig aparte que sólo sirve para instalar por streaming
  // con adb; aquí no se publica y quedaría suelto junto al artefacto.
  '--v4-signing-enabled', 'false',
  '--out', target, aligned,
], 'apksigner sign');

// 7 · Verificación del artefacto publicado, no del intermedio.
const report = run(sdk.apksigner, ['verify', '--verbose', '--print-certs', target], 'apksigner verify');
const digest = report.match(/SHA-256 digest:\s*([0-9a-f]{64})/i)?.[1] ?? '(no informada)';
const sum = createHash('sha256').update(readFileSync(target)).digest('hex');

say('');
say(`${name} · ${statSync(target).size} B`);
say(`  sha256 del fichero     : ${sum}`);
say(`  sha256 del certificado : ${digest}`);
for (const line of report.split('\n').filter((l) => /^Verified using/.test(l.trim()))) {
  say(`  ${line.trim()}`);
}

// 8 · Se añade a las sumas, sin tocar las que ya estaban.
const sumsPath = join(DIST, 'SHA256SUMS.txt');
const previous = existsSync(sumsPath)
  ? readFileSync(sumsPath, 'utf8').split('\n').filter((line) => line && !line.endsWith(name))
  : [];
writeFileSync(sumsPath, `${[...previous, `${sum}  ${name}`].sort().join('\n')}\n`, 'utf8');
say(`Sumas actualizadas en dist/SHA256SUMS.txt`);

/** Lee las entradas de un ZIP para volver a empaquetarlas. */
function readApkEntries(path) {
  const buffer = readFileSync(path);
  const out = [];
  // Directorio central: se localiza su firma desde el final del fichero.
  let end = buffer.length - 22;
  while (end >= 0 && buffer.readUInt32LE(end) !== 0x06054b50) end -= 1;
  if (end < 0) fail(`no parece un ZIP: ${path}`);
  const count = buffer.readUInt16LE(end + 10);
  let offset = buffer.readUInt32LE(end + 16);
  for (let i = 0; i < count; i += 1) {
    const method = buffer.readUInt16LE(offset + 10);
    const csize = buffer.readUInt32LE(offset + 20);
    const nameLen = buffer.readUInt16LE(offset + 28);
    const extraLen = buffer.readUInt16LE(offset + 30);
    const commentLen = buffer.readUInt16LE(offset + 32);
    const local = buffer.readUInt32LE(offset + 42);
    const entryName = buffer.toString('utf8', offset + 46, offset + 46 + nameLen);
    const localNameLen = buffer.readUInt16LE(local + 26);
    const localExtraLen = buffer.readUInt16LE(local + 28);
    const start = local + 30 + localNameLen + localExtraLen;
    const body = buffer.subarray(start, start + csize);
    out.push({
      name: slash(entryName),
      data: method === 0 ? Buffer.from(body) : inflateRawSync(body),
      store: entryName === 'resources.arsc',
    });
    offset += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}
