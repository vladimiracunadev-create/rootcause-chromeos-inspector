// Empaquetadores propios. Lo que se prueba es que dos builds del mismo árbol
// den el mismo byte: sin eso, nadie puede comprobar que el artefacto
// publicado sale del código publicado.

import test from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync, inflateRawSync } from 'node:zlib';
import { ar, crc32, targz, zip } from '../scripts/lib/archive.mjs';

const entradas = [
  { name: 'b.txt', data: 'segundo' },
  { name: 'a/uno.txt', data: 'primero' },
];

test('el ZIP ordena las entradas, así que no depende del orden de lectura', () => {
  const uno = zip(entradas);
  const otro = zip([...entradas].reverse());
  assert.deepEqual(uno, otro);
});

test('el ZIP conserva el contenido y su CRC', () => {
  const buffer = zip([{ name: 'x.txt', data: 'hola' }]);
  assert.equal(buffer.readUInt32LE(0), 0x04034b50);
  const nameLen = buffer.readUInt16LE(26);
  const extraLen = buffer.readUInt16LE(28);
  const csize = buffer.readUInt32LE(18);
  const body = buffer.subarray(30 + nameLen + extraLen, 30 + nameLen + extraLen + csize);
  assert.equal(inflateRawSync(body).toString('utf8'), 'hola');
  assert.equal(buffer.readUInt32LE(14), crc32(Buffer.from('hola', 'utf8')));
});

test('una entrada marcada `store` viaja sin comprimir', () => {
  const buffer = zip([{ name: 'resources.arsc', data: 'crudo', store: true }]);
  assert.equal(buffer.readUInt16LE(8), 0, 'el método debe ser 0 (almacenado)');
});

test('la cabecera gzip no delata el sistema que construyó', () => {
  const gz = targz([{ name: './x', data: 'y' }]);
  assert.equal(gz[9], 0x03, 'el byte de SO debe ser fijo');
  assert.equal(gz.readUInt32LE(4), 0, 'la marca de tiempo debe ser fija');
  assert.deepEqual(targz([{ name: './x', data: 'y' }]), gz, 'dos builds iguales');
});

test('el TAR guarda modo y contenido, y su suma de control cuadra', () => {
  const tar = gunzipSync(targz([{ name: './bin/run', data: 'script', mode: 0o755 }]));
  assert.equal(tar.toString('ascii', 0, 9), './bin/run');
  assert.equal(parseInt(tar.toString('ascii', 100, 107), 8), 0o755);
  assert.equal(tar.toString('utf8', 512, 518), 'script');
  let sum = 0;
  for (let i = 0; i < 512; i += 1) sum += i >= 148 && i < 156 ? 0x20 : tar[i];
  assert.equal(parseInt(tar.toString('ascii', 148, 154), 8), sum);
});

test('el AR escribe los nombres como dpkg los espera, sin barra final', () => {
  const archive = ar([{ name: 'debian-binary', data: '2.0\n' }, { name: 'data.tar.gz', data: 'x' }]);
  assert.equal(archive.subarray(0, 8).toString('ascii'), '!<arch>\n');
  assert.equal(archive.toString('ascii', 8, 24).trim(), 'debian-binary');
  // El primer miembro mide 4 bytes (par), así que el segundo empieza en 8+60+4.
  assert.equal(archive.toString('ascii', 72, 88).trim(), 'data.tar.gz');
});
