import test from 'node:test';
import assert from 'node:assert/strict';
import { describeFinding, LOCALES, strings } from '../extension/core/strings/index.mjs';
import { RULES } from '../extension/core/rule_engine.mjs';
import { UNOBSERVABLE_SURFACES } from '../extension/core/config.mjs';
import { demoSnapshot } from '../extension/core/demo.mjs';

const codes = Object.keys(LOCALES);

test('every locale covers every rule id', () => {
  for (const code of codes) {
    for (const rule of RULES) {
      assert.ok(strings(code).findings[rule.id], `${code} is missing ${rule.id}`);
    }
  }
});

test('every locale covers every declared coverage reason', () => {
  for (const code of codes) {
    for (const reason of Object.values(UNOBSERVABLE_SURFACES)) {
      assert.ok(strings(code).reason[reason], `${code} is missing reason ${reason}`);
    }
  }
});

test('locales expose the same key structure', () => {
  const shape = (table) => Object.entries(table)
    .flatMap(([group, value]) => (value && typeof value === 'object' && !Array.isArray(value)
      ? Object.keys(value).map((key) => `${group}.${key}`) : [group])).sort();
  assert.deepEqual(shape(LOCALES.es), shape(LOCALES.en));
});

test('an unknown locale falls back to Spanish instead of failing', () => {
  assert.equal(strings('klingon').code, 'es');
});

test('findings render evidence and recommendation in both languages', () => {
  const finding = { id: 'cpu-pressure', severity: 'critical', params: { value: 99, warning: 80, critical: 95 } };
  for (const code of codes) {
    const text = describeFinding(finding, code);
    assert.ok(text.evidence.includes('99'));
    assert.ok(text.recommendation.length > 10);
  }
});

test('the demo snapshot is marked as demo and exercises the rules', () => {
  const snapshot = demoSnapshot();
  assert.equal(snapshot.source, 'demo');
  assert.equal(snapshot.verdict, 'critical');
  assert.ok(snapshot.findings.length >= 2);
  assert.equal(snapshot.assessment, 'partial');
});
