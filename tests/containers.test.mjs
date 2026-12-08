// Capturas desde un contenedor de ChromeOS (Android o Crostini) y
// verificación de evidencia ajena. Lo que se prueba aquí es la honestidad del
// informe: un contenedor no puede hablar del anfitrión, y el informe lo dice.

import test from 'node:test';
import assert from 'node:assert/strict';
import { capture, toExport, verifyExport } from '../extension/core/snapshot.mjs';
import { CONTAINER_OF, MODALITIES, SCOPE } from '../extension/core/config.mjs';
import { RULES } from '../extension/core/rule_engine.mjs';
import { LOCALES, describeFinding } from '../extension/core/strings/index.mjs';

const proc = (total, idle) => [{ usage: { total, idle } }];
const noSleep = async () => {};

function containerApi(scope, os = 'linux') {
  let calls = 0;
  return {
    scope,
    runtime: { getPlatformInfo: async () => ({ os, arch: 'x86-64' }) },
    system: {
      cpu: {
        getInfo: async () => {
          calls += 1;
          return { numOfProcessors: 8, processors: proc(200 * calls, 100 * calls) };
        },
      },
      memory: { getInfo: async () => ({ capacity: 200, availableCapacity: 50 }) },
      storage: { getInfo: async () => [{ id: 'serial-del-disco', type: 'fixed', capacity: 2000 }] },
    },
  };
}

for (const [scope, container] of Object.entries(CONTAINER_OF)) {
  test(`una captura en ${container} mide el contenedor y lo declara`, async () => {
    const snapshot = await capture(containerApi(scope), undefined, noSleep);
    assert.equal(snapshot.scope, scope);
    assert.equal(snapshot.source, 'container');
    assert.equal(snapshot.metrics.cpu_percent, 50);
    assert.equal(snapshot.metrics.memory_used_percent, 75);
    // El hallazgo que impide leer estas cifras como cifras del Chromebook.
    const flag = snapshot.findings.find((f) => f.id === 'container-not-host');
    assert.ok(flag, 'falta el hallazgo container-not-host');
    assert.equal(flag.params.container, container);
    assert.notEqual(snapshot.verdict, 'normal');
    // El anfitrión queda declarado como no observable.
    assert.equal(snapshot.coverage.chromeos_host.status, 'unavailable');
    assert.equal(snapshot.coverage.chromeos_host.reason, 'container-cannot-read-chromeos-host');
    assert.equal(snapshot.assessment, 'partial');
  });

  test(`una captura en ${container} nunca se hace pasar por el anfitrión`, async () => {
    const snapshot = await capture(containerApi(scope, 'cros'), undefined, noSleep);
    assert.equal(snapshot.scope, scope, 'el alcance del contenedor no puede ascender a anfitrión');
    assert.ok(!snapshot.findings.some((f) => f.id === 'platform-unverified'));
  });

  test(`una captura en ${container} tampoco expone identificadores de disco`, async () => {
    const snapshot = await capture(containerApi(scope), undefined, noSleep);
    assert.ok(!JSON.stringify(snapshot).includes('serial-del-disco'));
  });
}

test('en el anfitrión no aparece el hallazgo de contenedor', async () => {
  const api = containerApi(SCOPE.CROSTINI, 'cros');
  delete api.scope;
  const snapshot = await capture(api, undefined, noSleep);
  assert.equal(snapshot.scope, SCOPE.HOST);
  assert.ok(!snapshot.findings.some((f) => f.id === 'container-not-host'));
  assert.equal(snapshot.coverage.chromeos_host, undefined);
});

test('verificar un informe íntegro, uno editado y uno ajeno', async () => {
  const report = await toExport(await capture(containerApi(SCOPE.ANDROID), undefined, noSleep));

  const intact = await verifyExport(report);
  assert.equal(intact.status, 'intact');
  assert.equal(intact.declared, intact.recomputed);
  assert.equal(intact.scope, SCOPE.ANDROID);

  const altered = await verifyExport({ ...report, verdict: 'normal' });
  assert.equal(altered.status, 'altered');
  assert.notEqual(altered.declared, altered.recomputed);

  for (const [bad, reason] of [
    [null, 'not-a-report-object'],
    [[], 'not-a-report-object'],
    [{ product: 'otra-cosa' }, 'foreign-product'],
    [{ product: report.product }, 'fingerprint-missing'],
    [{ product: report.product, fingerprint: { algorithm: 'md5', value: 'x' } }, 'fingerprint-missing'],
  ]) {
    const result = await verifyExport(bad);
    assert.equal(result.status, 'invalid');
    assert.equal(result.reason, reason);
  }
});

test('cada modalidad publicada declara qué mide, en los dos idiomas', () => {
  assert.ok(MODALITIES.length >= 4);
  for (const modality of MODALITIES) {
    assert.match(modality.artifact, /\{v\}/, `${modality.id} no versiona su artefacto`);
    assert.ok(modality.verify, `${modality.id} debe poder verificar evidencia`);
    if (modality.capture) assert.ok(modality.scope, `${modality.id} captura sin declarar alcance`);
    else assert.equal(modality.scope, null, `${modality.id} no captura y no debe declarar alcance`);
    for (const table of Object.values(LOCALES)) {
      const entry = table.modalities[modality.id];
      assert.ok(Array.isArray(entry) && entry[0] && entry[1],
        `${modality.id} sin texto en ${table.code}`);
    }
  }
});

test('el hallazgo de contenedor tiene texto en los dos idiomas y está en el catálogo', () => {
  assert.ok(RULES.some((r) => r.id === 'container-not-host'));
  for (const code of Object.keys(LOCALES)) {
    for (const container of ['android', 'crostini']) {
      const text = describeFinding({ id: 'container-not-host', params: { container } }, code);
      assert.notEqual(text.title, 'container-not-host', `sin título en ${code}`);
      assert.ok(text.evidence.length > 20);
      assert.ok(text.recommendation.length > 20);
    }
  }
});
