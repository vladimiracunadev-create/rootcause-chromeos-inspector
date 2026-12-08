// Orquestación de la captura y contrato de evidencia.
// La captura es siempre explícita: no hay temporizadores ni trabajo de fondo.

import {
  CONTAINER_OF, CONTAINER_SURFACE, CPU_SAMPLE_MS, DEFAULT_THRESHOLDS, EXPECTED_SURFACES,
  HISTORY_LIMIT, PRODUCT, PRODUCT_VERSION, SCHEMA_VERSION, SCOPE, UNOBSERVABLE_SURFACES,
} from './config.mjs';
import { cpuPercent, memoryInfo, platformInfo, storageInfo } from './collectors.mjs';
import { evaluate } from './rule_engine.mjs';

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/**
 * Captura el estado observable del equipo.
 *
 * @param api objeto compatible con `chrome` (inyectable para pruebas). Un
 *   adaptador de contenedor declara además `api.scope`: entonces la captura
 *   describe el contenedor y JAMÁS el ChromeOS anfitrión, y la regla
 *   `container-not-host` lo deja escrito en el propio informe.
 */
export async function capture(api, limits = DEFAULT_THRESHOLDS, sleep = wait) {
  const metrics = {};
  const coverage = {};
  const container = CONTAINER_OF[api?.scope] ?? null;
  let scope = container ? api.scope : SCOPE.UNVERIFIED;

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
    if (!container) {
      scope = platform.os === 'cros' ? SCOPE.HOST : SCOPE.FOREIGN;
    }
    return platform;
  });

  if (scope === SCOPE.HOST || container) {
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
    for (const surface of EXPECTED_SURFACES) {
      coverage[surface] = { status: 'unavailable', reason: 'chromeos-not-verified' };
    }
  }

  for (const [surface, reason] of Object.entries(UNOBSERVABLE_SURFACES)) {
    coverage[surface] = { status: 'unavailable', reason };
  }

  // En un contenedor se invierte el reparto: su propia superficie sí se lee,
  // y el anfitrión pasa a ser lo que no se puede mirar.
  if (container) {
    coverage[CONTAINER_SURFACE[container]] = {
      status: 'partial', reason: `${container}-container-self-readable`,
    };
    coverage.chromeos_host = {
      status: 'unavailable', reason: 'container-cannot-read-chromeos-host',
    };
  }

  return {
    schema_version: SCHEMA_VERSION,
    product: PRODUCT,
    version: PRODUCT_VERSION,
    captured_at: new Date().toISOString(),
    source: container ? 'container' : 'live',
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

/**
 * Vuelve a calcular la huella de un informe y la compara con la declarada.
 * Es la operación que ofrecen TODAS las modalidades, incluidas las que no
 * miden nada: verificar evidencia ajena no requiere leer el equipo.
 */
export async function verifyExport(report, subtle) {
  if (!report || typeof report !== 'object' || Array.isArray(report)) {
    return { status: 'invalid', reason: 'not-a-report-object' };
  }
  if (report.product !== PRODUCT) {
    return { status: 'invalid', reason: 'foreign-product' };
  }
  const declared = report.fingerprint;
  if (declared?.algorithm !== 'sha-256' || typeof declared.value !== 'string') {
    return { status: 'invalid', reason: 'fingerprint-missing' };
  }
  const recomputed = await fingerprint(report, subtle);
  return {
    status: recomputed === declared.value ? 'intact' : 'altered',
    reason: recomputed === declared.value ? 'fingerprint-matches' : 'fingerprint-mismatch',
    declared: declared.value,
    recomputed,
    scope: report.scope,
    captured_at: report.captured_at,
    version: report.version,
  };
}

/** Historial local acotado; la captura más reciente primero. */
export function addHistory(history, snapshot, limit = HISTORY_LIMIT) {
  return [snapshot, ...history].slice(0, limit);
}
