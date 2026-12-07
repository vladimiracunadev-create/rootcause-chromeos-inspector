// Guardián de «solo local»: tumba la build si la extensión pudiera hablar con
// la red, pedir permisos de host o tocar páginas del usuario.
// Es una comprobación estática y determinista, no una auditoría de seguridad.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import assert from 'node:assert/strict';
import { join } from 'node:path';

const EXPECTED_PERMISSIONS = ['system.cpu', 'system.memory', 'system.storage', 'storage'];
const NETWORK_SINKS = /\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|EventSource|importScripts|eval|Function)\s*\(/;
const REMOTE_URL = /(https?:)?\/\/(?!127\.0\.0\.1|localhost)[a-z0-9-]+\.[a-z]/i;
const PAGE_ACCESS = /\bchrome\.(tabs\.executeScript|scripting|webRequest|cookies|history|downloads|debugger|declarativeNetRequest)\b/;

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const manifest = JSON.parse(readFileSync('extension/manifest.json', 'utf8'));
const version = readFileSync('VERSION', 'utf8').trim();
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));

// 1 · Permisos exactos, sin host ni opcionales.
assert.equal(manifest.manifest_version, 3, 'manifest must be v3');
assert.deepEqual(manifest.permissions, EXPECTED_PERMISSIONS, 'permission set changed');
for (const forbidden of ['host_permissions', 'content_scripts', 'externally_connectable', 'optional_permissions', 'optional_host_permissions', 'web_accessible_resources']) {
  assert.ok(!(forbidden in manifest), `manifest must not declare ${forbidden}`);
}

// 2 · La CSP cierra la red para las páginas de la extensión.
assert.match(manifest.content_security_policy.extension_pages, /connect-src 'none'/, 'CSP must keep connect-src none');
assert.match(manifest.content_security_policy.extension_pages, /script-src 'self'/, 'CSP must keep script-src self');

// 3 · Versión coherente entre VERSION, manifest y package.json.
assert.equal(manifest.version, version, 'manifest version != VERSION');
assert.equal(pkg.version, version, 'package.json version != VERSION');

// 4 · Cero dependencias declaradas.
assert.deepEqual(pkg.dependencies, {}, 'runtime dependencies are not allowed');
assert.deepEqual(pkg.devDependencies, {}, 'dev dependencies are not allowed');

// 5 · Ningún sumidero de red, recurso remoto ni acceso a páginas en el código.
const sources = walk('extension').filter((path) => /\.(mjs|js|html|css)$/.test(path));
assert.ok(sources.length > 0, 'no extension sources found');
for (const path of sources) {
  const code = readFileSync(path, 'utf8');
  assert.doesNotMatch(code, NETWORK_SINKS, `network or dynamic-code sink in ${path}`);
  assert.doesNotMatch(code, REMOTE_URL, `remote resource referenced in ${path}`);
  assert.doesNotMatch(code, PAGE_ACCESS, `browsing-data API referenced in ${path}`);
}

console.log(`Local-only guard passed over ${sources.length} files (static check, not a full security audit).`);
