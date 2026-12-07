// Captura de demostración, marcada como tal (`source: 'demo'`).
// Permite evaluar el panel completo en cualquier equipo, sin un Chromebook y
// sin instalar nada. El panel la rotula en pantalla y en el JSON exportado.

import {
  DEFAULT_THRESHOLDS, PRODUCT, PRODUCT_VERSION, SCHEMA_VERSION, UNOBSERVABLE_SURFACES,
} from './config.mjs';
import { evaluate } from './rule_engine.mjs';

export function demoSnapshot(limits = DEFAULT_THRESHOLDS) {
  const metrics = {
    os: 'cros',
    architecture: 'x86-64',
    logical_cpu: 4,
    cpu_percent: 96.8,
    memory_total_bytes: 8_589_934_592,
    memory_available_bytes: 1_073_741_824,
    memory_used_percent: 87.5,
    storage_devices: [
      { type: 'fixed', capacity_bytes: 63_753_420_800 },
      { type: 'removable', capacity_bytes: 31_914_983_424 },
    ],
  };
  const coverage = {
    platform: { status: 'available', reason: 'local-api-readable' },
    cpu: { status: 'available', reason: 'local-api-readable' },
    memory: { status: 'available', reason: 'local-api-readable' },
    storage: { status: 'partial', reason: 'capacity-only-no-free-space' },
  };
  for (const [surface, reason] of Object.entries(UNOBSERVABLE_SURFACES)) {
    coverage[surface] = { status: 'unavailable', reason };
  }
  const scope = 'chromeos-browser-api';
  return {
    schema_version: SCHEMA_VERSION,
    product: PRODUCT,
    version: PRODUCT_VERSION,
    captured_at: '2026-01-01T12:00:00.000Z',
    source: 'demo',
    scope,
    coverage,
    metrics,
    ...evaluate(metrics, coverage, limits, scope),
    assessment: 'partial',
  };
}
