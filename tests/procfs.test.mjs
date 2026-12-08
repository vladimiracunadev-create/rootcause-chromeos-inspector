// Lectura de /proc. Las muestras son texto real de un Linux, no inventado:
// si el parser deja de casar, la modalidad no falla ruidosamente, sino que
// declara la superficie «no disponible», que es un síntoma mucho más callado.
// Por eso aquí se comprueba el valor, no sólo que no lance.

import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMeminfo, parseProcStat } from '../extension/core/procfs.mjs';
import { cpuPercent, memoryInfo } from '../extension/core/collectors.mjs';

const STAT_A = `cpu  1000 10 500 8000 200 0 30 0 0 0
cpu0 500 5 250 4000 100 0 15 0 0 0
cpu1 500 5 250 4000 100 0 15 0 0 0
intr 123456 0 0
ctxt 987654
btime 1700000000
processes 4321
procs_running 2
procs_blocked 0
softirq 1 2 3
`;

const STAT_B = `cpu  1600 10 700 8400 300 0 30 0 0 0
cpu0 800 5 350 4200 150 0 15 0 0 0
cpu1 800 5 350 4200 150 0 15 0 0 0
intr 223456 0 0
`;

const MEMINFO = `MemTotal:        8130484 kB
MemFree:          312480 kB
MemAvailable:    4065242 kB
Buffers:          102400 kB
Cached:          2048000 kB
SwapTotal:             0 kB
HugePages_Total:       0
Hugepagesize:       2048 kB
`;

test('/proc/stat da una CPU por núcleo, sin contar el agregado del kernel', () => {
  const info = parseProcStat(STAT_A);
  assert.equal(info.numOfProcessors, 2);
  assert.deepEqual(info.processors[0].usage, { total: 4870, idle: 4100 });
});

test('el porcentaje de CPU sale del intervalo entre dos lecturas de /proc/stat', () => {
  const before = parseProcStat(STAT_A).processors;
  const after = parseProcStat(STAT_B).processors;
  // Por núcleo avanzan 650 de total y 250 de reposo → 400/650 ocupado.
  assert.equal(cpuPercent(before, after), 61.5);
});

test('/proc/meminfo se lee en bytes y encaja con el colector de memoria', () => {
  const info = parseMeminfo(MEMINFO);
  assert.equal(info.capacity, 8130484 * 1024);
  assert.equal(info.availableCapacity, 4065242 * 1024);
  const metrics = memoryInfo(info);
  assert.equal(metrics.memory_used_percent, 50);
  assert.equal(metrics.memory_total_bytes, 8130484 * 1024);
});

test('/proc/meminfo ignora las líneas sin unidad y las que no son cifras', () => {
  const info = parseMeminfo('HugePages_Total:       0\nMemTotal: 1024 kB\nMemAvailable: 512 kB\n');
  assert.equal(info.capacity, 1024 * 1024);
  assert.equal(info.availableCapacity, 512 * 1024);
});

test('un /proc ilegible lanza en vez de devolver cifras inventadas', () => {
  assert.throws(() => parseProcStat('intr 1\nctxt 2\n'), /procstat-no-cpu/);
  assert.throws(() => parseProcStat('cpu0 1 2 3\n'), /procstat-invalid/);
  assert.throws(() => parseProcStat('cpu0 a b c d e\n'), /procstat-invalid/);
  assert.throws(() => parseMeminfo('MemFree: 10 kB\n'), /meminfo-missing-MemTotal/);
  assert.throws(() => parseMeminfo(MEMINFO.replace(/^MemAvailable.*$/m, '')), /meminfo-missing-MemAvailable/);
});
