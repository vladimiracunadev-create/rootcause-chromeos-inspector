// Genera los iconos PNG de la extensión desde código, sin dependencias.
// CI regenera y compara: un icono editado a mano rompe la build.
// Uso: node scripts/make-icons.mjs [--check]

import { deflateSync } from 'node:zlib';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

// 16-128 los usa la extensión; 192 y 512 los pide Chrome para poder instalar
// la PWA y para el lanzador de ChromeOS. El dibujo se genera a cualquier
// tamaño, así que añadirlos no cuesta otro juego de iconos.
const SIZES = [16, 32, 48, 128, 192, 512];
const OUT = 'extension/icons';
const BG = [16, 23, 34, 255];        // #101722
const RING = [86, 183, 239, 255];    // #56b7ef
const CORE = [81, 201, 155, 255];    // #51c99b

const crcTable = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = -1;
  for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

/** Lupa sobre fondo redondeado: anillo exterior y núcleo, escalados al tamaño. */
function pixel(size, x, y) {
  const c = (size - 1) / 2;
  const radius = size / 2;
  const corner = size * 0.18;
  const dx = Math.abs(x - c) - (radius - corner);
  const dy = Math.abs(y - c) - (radius - corner);
  if (dx > 0 && dy > 0 && Math.hypot(dx, dy) > corner) return [0, 0, 0, 0];

  const lensX = c - size * 0.06;
  const lensY = c - size * 0.06;
  const d = Math.hypot(x - lensX, y - lensY);
  const outer = size * 0.30;
  const inner = size * 0.21;
  if (d <= outer && d >= inner) return RING;
  if (d < inner * 0.55) return CORE;

  const t = (x - lensX + (y - lensY)) / 2;
  const n = (x - lensX - (y - lensY)) / 2;
  if (t > outer * 0.7 && t < size * 0.46 && Math.abs(n) <= Math.max(1, size * 0.055)) return RING;
  return BG;
}

function png(size) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  let offset = 0;
  for (let y = 0; y < size; y += 1) {
    raw[offset] = 0;
    offset += 1;
    for (let x = 0; x < size; x += 1) {
      const [r, g, b, a] = pixel(size, x, y);
      raw[offset] = r; raw[offset + 1] = g; raw[offset + 2] = b; raw[offset + 3] = a;
      offset += 4;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const check = process.argv.includes('--check');
mkdirSync(OUT, { recursive: true });
let failed = false;
for (const size of SIZES) {
  const path = `${OUT}/icon${size}.png`;
  const data = png(size);
  if (check) {
    let current = null;
    try { current = readFileSync(path); } catch { /* ausente */ }
    if (!current || !current.equals(data)) {
      console.error(`icon mismatch: ${path}`);
      failed = true;
    }
  } else {
    writeFileSync(path, data);
    console.log(`wrote ${path} (${data.length} bytes)`);
  }
}
if (failed) process.exit(1);
if (check) console.log(`Icons match their generator (${SIZES.length} files)`);
