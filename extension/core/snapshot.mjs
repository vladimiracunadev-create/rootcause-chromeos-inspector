// Orquestación de la captura y contrato de evidencia.
// La captura es siempre explícita: no hay temporizadores ni trabajo de fondo.

import {
  CPU_SAMPLE_MS, DEFAULT_THRESHOLDS, HISTORY_LIMIT, PRODUCT, PRODUCT_VERSION,
  SCHEMA_VERSION, UNOBSERVABLE_SURFACES,
} from './config.mjs';
import { cpuPercent, memoryInfo, platformInfo, storageInfo } from './collectors.mjs';
import { evaluate } from './rule_engine.mjs';

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/**
 * Captura el estado observable del equipo.
 * @param api objeto compatible con `chrome` (inyectable para pruebas).
 */
export async function capture(api, limits = DEFAULT_THRESHOLDS, sleep = wait) {
  const metrics = {};
  const coverage = {};
  let scope = 'platform-unverified';

  const collect = async (surface, fn) => {
    try {
      Object.assign(metrics, await fn());
      coverage[surface] = { status: 'available', reason: 'local-api-readable' };
    } catch (error) {
      coverage[surface] = { status: 'unavailable', reason: 'local-api-unreadable' };
    }
  };

  await collect('platform', async () => {
    const platform = platformInfo(await api.runtime.getPlatformInfo());
    scope = platform.os === 'cros' ? 'chromeos-browser-api' : 'non-chromeos-browser-api';
    return platform;
  });

  if (scope === 'chromeos-browser-api') {
    await Promise.all([
      collect('cpu', async () => {
        const first = await api.system.cpu.getInfo();
        await sleep(CPU_SAMPLE_MS);
        const second = await api.system.cpu.getInfo();
        return {
          logical_cpu: second.numOfProcessors,
          cpu_percent: cpuPercent(first.processors, second.processors),
        };
      }),
      collect('memory', async () => memoryInfo(await api.system.memory.getInfo())),
      collect('storage', async () => storageInfo(await api.system.storage.getInfo())),
    ]);
    if (coverage.storage.status === 'available') {
      coverage.storage = { status: 'partial', reason: 'capacity-only-no-free-space' };
    }
  } else {
    for (const surface of ['cpu', 'memory', 'storage']) {
      coverage[surface] = { status: 'unavailable', reason: 'chromeos-not-verified' };
    }
  }

  for (const [surface, reason] of Object.entries(UNOBSERVABLE_SURFACES)) {
    coverage[surface] = { status: 'unavailable', reason };
  }

  return {
    schema_version: SCHEMA_VERSION,
    product: PRODUCT,
    version: PRODUCT_VERSION,
    captured_at: new Date().toISOString(),
    source: 'live',
    scope,
    coverage,
    metrics,
    ...evaluate(metrics, coverage, limits, scope),
    assessment: 'partial',
  };
}

/** JSON canónico: claves ordenadas, para que la huella sea reproducible. */
export function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    const body = Object.keys(value).sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`)
      .join(',');
    return `{${body}}`;
  }
  return JSON.stringify(value === undefined ? null : value);
}

/**
 * Huella SHA-256 del JSON canónico, sin incluir la huella misma.
 * Detecta cualquier edición posterior del informe exportado.
 */
export async function fingerprint(snapshot, subtle = globalThis.crypto.subtle) {
  const { fingerprint: _ignored, ...rest } = snapshot;
  const bytes = new TextEncoder().encode(canonicalJson(rest));
  const digest = await subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Informe exportable: la captura más su huella verificable. */
export async function toExport(snapshot, subtle) {
  return { ...snapshot, fingerprint: { algorithm: 'sha-256', value: await fingerprint(snapshot, subtle) } };
}

/** Historial local acotado; la captura más reciente primero. */
export function addHistory(history, snapshot, limit = HISTORY_LIMIT) {
  return [snapshot, ...history].slice(0, limit);
}
