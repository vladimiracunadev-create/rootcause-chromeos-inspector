// Comprueba la sintaxis de todo el JavaScript del repositorio y que los JSON
// versionados sean válidos. Sin dependencias.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const ROOTS = ['extension', 'packages', 'scripts', 'tests'];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const files = ROOTS.flatMap(walk);
const scripts = files.filter((path) => /\.(mjs|js)$/.test(path));
for (const path of scripts) {
  execFileSync(process.execPath, ['--check', path], { stdio: 'pipe' });
}

const jsons = [
  'package.json', 'extension/manifest.json', 'packages/pwa/manifest.webmanifest',
  ...files.filter((p) => p.endsWith('.json')),
];
for (const path of jsons) JSON.parse(readFileSync(path, 'utf8'));

console.log(`Syntax check passed: ${scripts.length} scripts, ${jsons.length} JSON files.`);
