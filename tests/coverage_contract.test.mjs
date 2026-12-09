// El contrato que impide que un informe incompleto se lea como completo:
// toda métrica que el motor puede emitir tiene que tener nombre en los dos
// idiomas y una superficie de cobertura que explique su ausencia.

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXPECTED_SURFACES, METRIC_SURFACE, SCOPE, UNOBSERVABLE_SURFACES,
} from '../extension/core/config.mjs';
import { capture } from '../extension/core/snapshot.mjs';
import { LOCALES } from '../extension/core/strings/index.mjs';

/** Doble de las APIs del navegador en un ChromeOS que responde a todo. */
function healthyApi() {
  const cpu = (total, idle) => ({
    numOfProcessors: 2,
    processors: [{ usage: { total, idle } }, { usage: { total, idle } }],
  });
  let tick = 0;
  return {
    runtime: { getPlatformInfo: async () => ({ os: 'cros', arch: 'x86-64' }) },
    system: {
      cpu: {
        getInfo: async () => {
          tick += 1;
          return tick === 1 ? cpu(1000, 800) : cpu(2000, 1500);
        },
      },
      memory: { getInfo: async () => ({ capacity: 8 * 1024 ** 3, availableCapacity: 2 * 1024 ** 3 }) },
      storage: { getInfo: async () => [{ type: 'fixed', capacity: 128 * 1024 ** 3 }] },
    },
  };
}

const noSleep = async () => {};

test('every metric the engine emits has a surface that explains its absence', async () => {
  const snapshot = await capture(healthyApi(), { warning: 80, critical: 95 }, noSleep);
  for (const key of Object.keys(snapshot.metrics)) {
    if (key === 'storage_devices') continue;
    assert.ok(METRIC_SURFACE[key], `metric ${key} has no surface in METRIC_SURFACE`);
  }
});

test('every surface named by METRIC_SURFACE is really reported by a capture', async () => {
  const snapshot = await capture(healthyApi(), { warning: 80, critical: 95 }, noSleep);
  for (const [metric, surface] of Object.entries(METRIC_SURFACE)) {
    assert.ok(snapshot.coverage[surface], `${metric} points at unknown surface ${surface}`);
  }
});

test('every metric has a label in every language', () => {
  for (const [code, table] of Object.entries(LOCALES)) {
    for (const key of Object.keys(METRIC_SURFACE)) {
      assert.ok(table.metrics[key], `${code} is missing the label for ${key}`);
    }
  }
});

test('a surface that fails is reported unavailable, never silently dropped', async () => {
  const api = healthyApi();
  api.system.memory.getInfo = async () => { throw new Error('memory-invalid'); };
  const snapshot = await capture(api, { warning: 80, critical: 95 }, noSleep);

  assert.equal(snapshot.coverage.memory.status, 'unavailable');
  assert.equal(snapshot.metrics.memory_used_percent, undefined);
  // Y además queda escrito como hallazgo: el informe se declara parcial.
  assert.ok(snapshot.findings.some((f) => f.id === 'surface-unavailable' && f.surface === 'memory'));
  assert.equal(snapshot.assessment, 'partial');
});

test('a capture never claims to observe what the edition cannot see', async () => {
  const snapshot = await capture(healthyApi(), { warning: 80, critical: 95 }, noSleep);
  for (const [surface, reason] of Object.entries(UNOBSERVABLE_SURFACES)) {
    assert.deepEqual(snapshot.coverage[surface], { status: 'unavailable', reason });
  }
  // La capacidad de los discos se lee, el espacio libre no: la única API de
  // Chrome que lo informa sigue en canal Dev. La cobertura queda PARCIAL.
  assert.equal(snapshot.coverage.storage.status, 'partial');
  assert.equal(snapshot.coverage.storage.reason, 'capacity-only-no-free-space');
});

test('a capture on a platform that is not ChromeOS measures nothing', async () => {
  const api = healthyApi();
  api.runtime.getPlatformInfo = async () => ({ os: 'win', arch: 'x86-64' });
  const snapshot = await capture(api, { warning: 80, critical: 95 }, noSleep);

  assert.equal(snapshot.scope, SCOPE.FOREIGN);
  for (const surface of EXPECTED_SURFACES) {
    assert.equal(snapshot.coverage[surface].status, 'unavailable');
  }
  assert.equal(snapshot.metrics.cpu_percent, undefined);
  assert.ok(snapshot.findings.some((f) => f.id === 'platform-unverified'));
});
