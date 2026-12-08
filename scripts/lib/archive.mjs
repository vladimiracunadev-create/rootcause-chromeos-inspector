// Empaquetadores deterministas escritos a mano: ZIP (extensión, PWA, APK),
// TAR+GZIP y AR (paquete .deb de Crostini).
//
// Por qué a mano: el repositorio declara cero dependencias, y la build tiene
// que dar el mismo byte en Windows, en Linux y en CI. Las fechas van fijas,
// las entradas ordenadas y la cabecera gzip no delata el sistema, así que dos
// builds del mismo árbol coinciden byte a byte.
//
// Esto vale para los MISMOS bytes de entrada: un checkout con finales de línea
// convertidos (`core.autocrlf`) produce otro paquete, porque el contenido es
// otro. Para comprobar reproducibilidad hay que partir de `git archive`.

import { deflateRawSync, gzipSync } from 'node:zlib';

/** Fecha fija de todas las entradas: 2020-01-01 00:00:00 UTC. */
export const FIXED_EPOCH = 1577836800;

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

/** CRC-32 (el mismo polinomio que usa PNG y ZIP). */
export function crc32(buffer) {
  let c = -1;
  for (let i = 0; i < buffer.length; i += 1) c = CRC_TABLE[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

const u16 = (value) => { const b = Buffer.alloc(2); b.writeUInt16LE(value); return b; };
const u32 = (value) => { const b = Buffer.alloc(4); b.writeUInt32LE(value >>> 0); return b; };

/** Hora y fecha MS-DOS de FIXED_EPOCH: 1 de enero de 2020, 00:00. */
const DOS_TIME = u16(0);
const DOS_DATE = u16(((2020 - 1980) << 9) | (1 << 5) | 1);

/**
 * Escribe un ZIP.
 * @param entries [{ name, data, mode?, store? }] — `store` deja la entrada sin
 *   comprimir, que es lo que exigen algunos recursos de un APK.
 */
export function zip(entries) {
  const sorted = [...entries].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const locals = [];
  const central = [];
  let offset = 0;

  for (const entry of sorted) {
    const name = Buffer.from(entry.name, 'utf8');
    const data = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data, 'utf8');
    const store = entry.store === true;
    const body = store ? data : deflateRawSync(data, { level: 9 });
    const method = store ? 0 : 8;
    const sum = crc32(data);
    const mode = entry.mode ?? 0o644;

    const local = Buffer.concat([
      u32(0x04034b50), u16(20), u16(0), u16(method), DOS_TIME, DOS_DATE,
      u32(sum), u32(body.length), u32(data.length), u16(name.length), u16(0), name,
    ]);
    locals.push(local, body);

    central.push(Buffer.concat([
      u32(0x02014b50), u16(20), u16(20), u16(0), u16(method), DOS_TIME, DOS_DATE,
      u32(sum), u32(body.length), u32(data.length),
      u16(name.length), u16(0), u16(0), u16(0), u16(0),
      u32((mode | 0o100000) << 16), u32(offset), name,
    ]));
    offset += local.length + body.length;
  }

  const directory = Buffer.concat(central);
  const end = Buffer.concat([
    u32(0x06054b50), u16(0), u16(0), u16(sorted.length), u16(sorted.length),
    u32(directory.length), u32(offset), u16(0),
  ]);
  return Buffer.concat([...locals, directory, end]);
}

function tarHeader({ name, size, mode, type, uname = 'root', gname = 'root' }) {
  const header = Buffer.alloc(512, 0);
  const put = (text, at, len) => header.write(String(text).slice(0, len), at, len, 'ascii');
  const octal = (value, at, len) => put(value.toString(8).padStart(len - 1, '0'), at, len);

  if (Buffer.byteLength(name) > 100) throw new Error(`tar-name-too-long: ${name}`);
  put(name, 0, 100);
  octal(mode, 100, 8);
  octal(0, 108, 8);
  octal(0, 116, 8);
  octal(size, 124, 12);
  octal(FIXED_EPOCH, 136, 12);
  header.write('        ', 148, 8, 'ascii'); // la suma se calcula con blancos
  put(type, 156, 1);
  put('ustar', 257, 6);
  put('00', 263, 2);
  put(uname, 265, 32);
  put(gname, 297, 32);

  let sum = 0;
  for (const byte of header) sum += byte;
  put(sum.toString(8).padStart(6, '0'), 148, 7);
  header[154] = 0;
  return header;
}

/**
 * Escribe un TAR y lo comprime con gzip.
 * @param entries [{ name, data?, mode?, dir? }] — `dir: true` crea un directorio.
 */
export function targz(entries) {
  const blocks = [];
  for (const entry of entries) {
    if (entry.dir) {
      blocks.push(tarHeader({ name: `${entry.name}/`, size: 0, mode: entry.mode ?? 0o755, type: '5' }));
      continue;
    }
    const data = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data, 'utf8');
    blocks.push(tarHeader({ name: entry.name, size: data.length, mode: entry.mode ?? 0o644, type: '0' }));
    blocks.push(data);
    const pad = (512 - (data.length % 512)) % 512;
    if (pad) blocks.push(Buffer.alloc(pad, 0));
  }
  blocks.push(Buffer.alloc(1024, 0)); // fin de archivo
  const gz = gzipSync(Buffer.concat(blocks), { level: 9, mtime: 0 });
  // Byte 9 de la cabecera gzip: el sistema operativo que comprimió. zlib lo
  // rellena con el de la máquina (3 en Unix, 10 en Windows), y era el ÚNICO
  // byte en el que diferían el mismo paquete construido en Windows y en CI.
  // Se fija a 3 para que la build sea reproducible en cualquier sistema.
  gz[9] = 0x03;
  return gz;
}

/** Escribe un archivo AR en formato común, que es el envoltorio de un .deb. */
export function ar(members) {
  const parts = [Buffer.from('!<arch>\n', 'ascii')];
  for (const member of members) {
    const data = Buffer.isBuffer(member.data) ? member.data : Buffer.from(member.data, 'utf8');
    const header = Buffer.alloc(60, 0x20);
    // dpkg escribe los nombres sin barra final; se respeta ese formato.
    header.write(member.name.slice(0, 16), 0, 16, 'ascii');
    header.write(String(FIXED_EPOCH), 16, 12, 'ascii');
    header.write('0', 28, 6, 'ascii');
    header.write('0', 34, 6, 'ascii');
    header.write('100644', 40, 8, 'ascii');
    header.write(String(data.length), 48, 10, 'ascii');
    header.write('`\n', 58, 2, 'ascii');
    parts.push(header, data);
    if (data.length % 2 === 1) parts.push(Buffer.from('\n', 'ascii'));
  }
  return Buffer.concat(parts);
}
