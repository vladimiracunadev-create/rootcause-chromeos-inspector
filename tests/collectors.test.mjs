import test from 'node:test';
import assert from 'node:assert/strict';
import { cpuPercent, memoryInfo, platformInfo, storageInfo } from '../extension/core/collectors.mjs';

const proc = (total, idle) => [{ usage: { total, idle } }];

test('CPU usage is computed over the interval, not the absolute counters', () => {
  assert.equal(cpuPercent(proc(100, 70), proc(200, 140)), 30);
});

test('an empty CPU interval is an error, never 0 %', () => {
  assert.throws(() => cpuPercent(proc(10, 5), proc(10, 5)), /cpu-interval-empty/);
});

test('a changed CPU topology is rejected', () => {
  assert.throws(() => cpuPercent(proc(1, 0), []), /cpu-topology-changed/);
});

test('idle larger than total is an invalid sample', () => {
  assert.throws(() => cpuPercent(proc(0, 0), proc(10, 20)), /cpu-sample-invalid/);
});

test('memory percentage is rounded to one decimal', () => {
  assert.equal(memoryInfo({ capacity: 100, availableCapacity: 20 }).memory_used_percent, 80);
});

test('available memory above capacity is rejected', () => {
  assert.throws(() => memoryInfo({ capacity: 10, availableCapacity: 20 }), /memory-invalid/);
});

test('storage keeps capacity and drops every disk identifier', () => {
  const result = storageInfo([{ id: 'DISK-SERIAL', name: 'INTERNAL', type: 'fixed', capacity: 20 }]);
  assert.deepEqual(result, { storage_devices: [{ type: 'fixed', capacity_bytes: 20 }] });
  assert.ok(!JSON.stringify(result).includes('DISK-SERIAL'));
});

test('storage rejects a non-array payload', () => {
  assert.throws(() => storageInfo(null), /storage-invalid/);
});

test('platform info keeps only os and architecture', () => {
  assert.deepEqual(platformInfo({ os: 'cros', arch: 'x86-64', nacl_arch: 'x86-64' }), { os: 'cros', architecture: 'x86-64' });
});
