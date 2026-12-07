import test from 'node:test';
import assert from 'node:assert/strict';
import { addHistory, canonicalJson, capture, fingerprint, toExport } from '../extension/core/snapshot.mjs';
import { HISTORY_LIMIT } from '../extension/core/config.mjs';

const proc = (total, idle) => [{ usage: { total, idle } }];
const noSleep = async () => {};

function mockApi(os = 'cros') {
  let calls = 0;
  return {
    runtime: { getPlatformInfo: async () => ({ os, arch: 'x86-64' }) },
    system: {
      cpu: {
        getInfo: async () => {
          calls += 1;
          return { numOfProcessors: 4, processors: proc(100 * calls, 70 * calls) };
        },
      },
      memory: { getInfo: async () => ({ capacity: 100, availableCapacity: 20 }) },
      storage: { getInfo: async () => [{ id: 'serial', type: 'fixed', capacity: 1000 }] },
    },
  };
}

test('a capture on ChromeOS declares its own limits', async () => {
  const snapshot = await capture(mockApi(), undefined, noSleep);
  assert.equal(snapshot.scope, 'chromeos-browser-api');
  assert.equal(snapshot.source, 'live');
  assert.equal(snapshot.metrics.cpu_percent, 30);
  assert.equal(snapshot.assessment, 'partial');
  assert.equal(snapshot.coverage.storage.status, 'partial');
  assert.equal(snapshot.coverage.security.status, 'unavailable');
  assert.equal(snapshot.coverage.network.status, 'unavailable');
});

test('outside ChromeOS nothing is captured and nothing is claimed', async () => {
  const snapshot = await capture(mockApi('linux'), undefined, noSleep);
  assert.equal(snapshot.metrics.cpu_percent, undefined);
  assert.equal(snapshot.verdict, 'warning');
  assert.equal(snapshot.findings[0].id, 'platform-unverified');
});

test('a collector that fails becomes unavailable coverage, never a clean verdict', async () => {
  const api = mockApi();
  api.system.cpu.getInfo = async () => { throw new Error('boom'); };
  api.system.memory.getInfo = async () => { throw new Error('boom'); };
  const snapshot = await capture(api, undefined, noSleep);
  assert.notEqual(snapshot.verdict, 'normal');
  assert.equal(snapshot.coverage.cpu.status, 'unavailable');
  assert.ok(snapshot.findings.some((f) => f.id === 'surface-unavailable'));
});

test('no capture ever carries a disk identifier', async () => {
  const snapshot = await capture(mockApi(), undefined, noSleep);
  assert.ok(!JSON.stringify(snapshot).includes('serial'));
});

test('canonical JSON orders keys so the fingerprint is reproducible', () => {
  assert.equal(canonicalJson({ b: 1, a: [2, { d: 4, c: 3 }] }), '{"a":[2,{"c":3,"d":4}],"b":1}');
});

test('the fingerprint detects any later edit of the report', async () => {
  const snapshot = await capture(mockApi(), undefined, noSleep);
  const report = await toExport(snapshot);
  assert.equal(report.fingerprint.algorithm, 'sha-256');
  assert.match(report.fingerprint.value, /^[0-9a-f]{64}$/);
  assert.equal(await fingerprint(report), report.fingerprint.value);
  const tampered = { ...report, verdict: 'normal' };
  assert.notEqual(await fingerprint(tampered), report.fingerprint.value);
});

test('history keeps the newest capture first and stays bounded', () => {
  const full = addHistory(Array.from({ length: HISTORY_LIMIT }, (_, i) => ({ i })), { i: 'new' });
  assert.equal(full.length, HISTORY_LIMIT);
  assert.equal(full[0].i, 'new');
});
