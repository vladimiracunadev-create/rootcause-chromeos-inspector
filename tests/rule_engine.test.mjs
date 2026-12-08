import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, RULES } from '../extension/core/rule_engine.mjs';
import { thresholds } from '../extension/core/config.mjs';

const CROS = 'chromeos-browser-api';
const ok = { status: 'available', reason: 'local-api-readable' };
const fullCoverage = { platform: ok, cpu: ok, memory: ok, storage: { status: 'partial', reason: 'capacity-only-no-free-space' } };

test('no evaluated metric yields unknown, never normal', () => {
  assert.equal(evaluate({}, fullCoverage, undefined, CROS).verdict, 'unknown');
});

test('a value above the critical threshold wins over a warning', () => {
  const result = evaluate({ cpu_percent: 96, memory_used_percent: 81 }, fullCoverage, undefined, CROS);
  assert.equal(result.verdict, 'critical');
  assert.equal(result.findings.length, 2);
});

test('values below the warning threshold produce a clean verdict', () => {
  const result = evaluate({ cpu_percent: 10, memory_used_percent: 20 }, fullCoverage, undefined, CROS);
  assert.equal(result.verdict, 'normal');
  assert.equal(result.score, 0);
});

test('a failed surface raises surface-unavailable and keeps the report partial', () => {
  const coverage = { ...fullCoverage, cpu: { status: 'unavailable', reason: 'local-api-unreadable' } };
  const result = evaluate({ memory_used_percent: 10 }, coverage, undefined, CROS);
  const finding = result.findings.find((f) => f.id === 'surface-unavailable');
  assert.ok(finding, 'expected surface-unavailable');
  assert.equal(finding.params.surface, 'cpu');
  assert.equal(result.verdict, 'warning');
});

test('an unverified platform is reported as a finding, not as normal', () => {
  const result = evaluate({}, {}, undefined, 'non-chromeos-browser-api');
  assert.equal(result.findings[0].id, 'platform-unverified');
  assert.equal(result.verdict, 'warning');
});

test('the score is cumulative and capped at 100', () => {
  const coverage = {
    cpu: { status: 'unavailable', reason: 'local-api-unreadable' },
    memory: { status: 'unavailable', reason: 'local-api-unreadable' },
    storage: { status: 'unavailable', reason: 'local-api-unreadable' },
  };
  const result = evaluate({ cpu_percent: 99, memory_used_percent: 99 }, coverage, undefined, CROS);
  assert.ok(result.score <= 100);
  assert.ok(result.score >= 70);
});

test('custom thresholds change the severity', () => {
  const limits = thresholds(40, 60);
  assert.equal(evaluate({ cpu_percent: 45 }, fullCoverage, limits, CROS).findings[0].severity, 'warning');
  assert.equal(evaluate({ cpu_percent: 65 }, fullCoverage, limits, CROS).findings[0].severity, 'critical');
});

test('thresholds must be ordered and inside 1-100', () => {
  assert.throws(() => thresholds(95, 80), /thresholds-invalid/);
  assert.throws(() => thresholds(0, 50), /thresholds-invalid/);
  assert.throws(() => thresholds(50, 101), /thresholds-invalid/);
});

test('every rule id is published in the catalogue', () => {
  assert.deepEqual(RULES.map((r) => r.id).sort(),
    ['container-not-host', 'cpu-pressure', 'memory-pressure', 'platform-unverified', 'surface-unavailable']);
});
