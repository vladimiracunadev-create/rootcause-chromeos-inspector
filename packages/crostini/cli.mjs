#!/usr/bin/env node
// RootCause ChromeOS Inspector — modalidad Linux para Crostini.
//
// Mide el CONTENEDOR Linux, nunca el ChromeOS anfitrión: Crostini está aislado
// y no existe forma de cruzar ese límite. Cada captura sale con el hallazgo
// `container-not-host` incorporado, para que el informe no se pueda leer como
// un diagnóstico del Chromebook.
//
// Sin red, sin dependencias y sin trabajo en segundo plano: una invocación,
// una captura.

import { readFileSync, writeFileSync } from 'node:fs';
import { argv, exit, platform, stdout } from 'node:process';
import {
  DEFAULT_THRESHOLDS, MODALITIES, PRODUCT, PRODUCT_VERSION, thresholds,
} from '../../extension/core/config.mjs';
import { capture, toExport, verifyExport } from '../../extension/core/snapshot.mjs';
import { describeFinding, strings } from '../../extension/core/strings/index.mjs';
import host from './host-procfs.mjs';

const t = strings('es');
const say = (line = '') => stdout.write(`${line}\n`);

const AYUDA = `RootCause ChromeOS Inspector ${PRODUCT_VERSION} — modalidad Crostini

Uso:
  rootcause-chromeos capturar [--salida INFORME.json] [--umbrales A,C]
  rootcause-chromeos verificar INFORME.json
  rootcause-chromeos modalidades
  rootcause-chromeos --version | --ayuda

ADVERTENCIA DE ALCANCE
  Esta modalidad lee /proc del contenedor Linux. NO mide el ChromeOS
  anfitrión y no puede medirlo. Para el Chromebook, usa la extensión MV3.

Opciones:
  --salida RUTA     escribe el informe en RUTA en vez de la salida estándar.
  --umbrales A,C    advertencia y crítico en por ciento (por omisión ${DEFAULT_THRESHOLDS.warning},${DEFAULT_THRESHOLDS.critical}).

Códigos de salida:
  0 correcto · 1 error de uso o de lectura · 2 huella alterada`;

function parseArgs(args) {
  const options = { umbrales: DEFAULT_THRESHOLDS, salida: null, resto: [] };
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--salida') {
      options.salida = args[i += 1];
      if (!options.salida) throw new Error('falta la ruta de --salida');
    } else if (arg === '--umbrales') {
      const value = args[i += 1] ?? '';
      const [warning, critical] = value.split(',').map(Number);
      options.umbrales = thresholds(warning, critical);
    } else if (arg.startsWith('--')) {
      throw new Error(`opción desconocida: ${arg}`);
    } else {
      options.resto.push(arg);
    }
  }
  return options;
}

function imprimirResumen(snapshot) {
  say(`Alcance   : ${t.scope[snapshot.scope] ?? snapshot.scope}`);
  say(`Capturado : ${snapshot.captured_at}`);
  say(`Veredicto : ${t.verdict[snapshot.verdict]} · ${t.ui.score} ${snapshot.score}/100 · ${t.ui.coverage_label} ${t.assessment[snapshot.assessment]}`);
  // Una métrica que falta se declara NO OBSERVABLE, igual que en el panel:
  // un guion se podría leer como un cero medido.
  const cpu = snapshot.metrics.cpu_percent;
  const ram = snapshot.metrics.memory_used_percent;
  const gib = (bytes) => `${(bytes / 1024 ** 3).toFixed(2)} GiB`;
  say(`CPU       : ${cpu === undefined ? t.ui.not_observable : `${cpu} % (${snapshot.metrics.logical_cpu ?? '?'} lógicas)`}`);
  say(`RAM       : ${ram === undefined ? t.ui.not_observable : `${ram} % de ${gib(snapshot.metrics.memory_total_bytes)}`}`);
  const discos = snapshot.metrics.storage_devices ?? [];
  say(`Capacidad : ${discos.length === 0 ? t.ui.not_observable : discos.map((d) => `${d.type} ${gib(d.capacity_bytes)}`).join(' · ')}`);
  say(`            ${t.reason['capacity-only-no-free-space']}`);
  say();
  say(`${t.ui.findings}:`);
  for (const finding of snapshot.findings) {
    const texto = describeFinding(finding, 'es');
    say(`  [${t.severity[finding.severity]}] ${texto.title} (${finding.id})`);
    say(`      ${texto.evidence}`);
    say(`      → ${texto.recommendation}`);
  }
  if (snapshot.findings.length === 0) say(`  ${t.ui.no_findings}`);
}

async function capturar(options) {
  // Fuera de Linux no hay contenedor que medir. Sin esta guarda, la captura
  // leeria el disco del sistema anfitrion y lo etiquetaria como «contenedor
  // Crostini»: una atribucion falsa, que es justo lo que este producto no
  // puede permitirse. Se rechaza en vez de informar algo que no es.
  if (platform !== 'linux') {
    throw new Error(`esta modalidad solo mide un contenedor Linux; aqui el sistema es «${platform}». `
      + 'Para medir el Chromebook, usa la extension MV3.');
  }
  const snapshot = await capture(host, options.umbrales);
  const report = await toExport(snapshot);
  imprimirResumen(snapshot);
  say();
  say(`${t.ui.fingerprint}: ${report.fingerprint.value}`);
  const json = `${JSON.stringify(report, null, 2)}\n`;
  if (options.salida) {
    writeFileSync(options.salida, json, 'utf8');
    say(`Informe escrito en ${options.salida}`);
  } else {
    say();
    stdout.write(json);
  }
  return 0;
}

async function verificar(ruta) {
  if (!ruta) throw new Error('falta la ruta del informe');
  let report;
  try {
    report = JSON.parse(readFileSync(ruta, 'utf8'));
  } catch (error) {
    throw new Error(`no se pudo leer un JSON en ${ruta}: ${error.message}`);
  }
  const result = await verifyExport(report);
  say(`Informe   : ${ruta}`);
  if (result.status === 'invalid') {
    say(`Resultado : ${t.ui.verify_invalid} (${result.reason})`);
    return 1;
  }
  say(`${t.ui.verify_of}: ${result.captured_at} · v${result.version} · ${t.scope[result.scope] ?? result.scope}`);
  say(`${t.ui.verify_declared}  : ${result.declared}`);
  say(`${t.ui.verify_recomputed}: ${result.recomputed}`);
  if (result.status === 'intact') {
    say(`Resultado : ${t.ui.verify_intact}`);
    return 0;
  }
  say(`Resultado : ${t.ui.verify_altered}`);
  return 2;
}

function modalidades() {
  say(`${t.ui.modalities_title} de ${PRODUCT} ${PRODUCT_VERSION}:`);
  for (const modality of MODALITIES) {
    const [nombre, mide] = t.modalities[modality.id] ?? [modality.id, '?'];
    say(`  ${nombre}`);
    say(`    artefacto : ${modality.artifact.replace('{v}', PRODUCT_VERSION)}`);
    say(`    ${t.ui.measures.toLowerCase()}      : ${mide}`);
  }
  return 0;
}

async function main() {
  const args = argv.slice(2);
  if (args.length === 0 || args.includes('--ayuda') || args.includes('-h')) { say(AYUDA); return 0; }
  if (args.includes('--version')) { say(PRODUCT_VERSION); return 0; }

  const options = parseArgs(args);
  const comando = options.resto[0];
  if (comando === 'capturar') return capturar(options);
  if (comando === 'verificar') return verificar(options.resto[1]);
  if (comando === 'modalidades') return modalidades();
  throw new Error(`comando desconocido: ${comando ?? '(ninguno)'}`);
}

try {
  exit(await main());
} catch (error) {
  say(`Error: ${error.message}`);
  say('Usa --ayuda para ver el uso.');
  exit(1);
}
