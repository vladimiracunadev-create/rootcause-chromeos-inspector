// Lectura de /proc, sin E/S: recibe el texto y devuelve la forma que esperan
// los colectores. Lo usan las modalidades que corren dentro de un contenedor
// de ChromeOS (Crostini y Android), que es lo único que /proc describe.
//
// Este módulo no sabe de ficheros ni de puentes nativos a propósito: así se
// prueba con texto fijo y las dos modalidades comparten exactamente el mismo
// cálculo que la extensión aplica a las cifras de Chrome.
//
// Se recorren las líneas a mano en vez de armar expresiones regulares con
// plantillas: un escape perdido en una plantilla deja un patrón que no casa
// con nada y se manifiesta como «la superficie no se pudo leer», que es
// justamente el síntoma que más cuesta distinguir de un equipo real.

const KB = 1024;

/** Campos de una línea de /proc, sin el nombre. */
const columns = (line) => line.trim().split(/\s+/);

/**
 * Convierte /proc/stat a la forma de `chrome.system.cpu.getInfo()`.
 * `total` suma todos los tiempos y `idle` incluye la espera de E/S, igual que
 * hace Chrome, para que `cpuPercent()` valga sin cambios.
 */
export function parseProcStat(text) {
  const processors = [];
  for (const line of String(text).split('\n')) {
    const fields = columns(line);
    const name = fields[0];
    // `cpu` a secas es el agregado del kernel; sólo interesan cpu0, cpu1, …
    if (!name.startsWith('cpu') || name === 'cpu' || !/^[0-9]+$/.test(name.slice(3))) continue;
    const times = fields.slice(1).map(Number);
    if (times.length < 5 || times.some((value) => !Number.isFinite(value) || value < 0)) {
      throw new Error('procstat-invalid');
    }
    const total = times.reduce((acc, value) => acc + value, 0);
    const idle = times[3] + times[4];
    processors.push({ usage: { total, idle } });
  }
  if (processors.length === 0) throw new Error('procstat-no-cpu');
  return { numOfProcessors: processors.length, processors };
}

/**
 * Convierte /proc/meminfo a capacidad y memoria disponible, en bytes.
 * Las líneas tienen la forma `MemTotal:       8130484 kB`.
 */
export function parseMeminfo(text) {
  const values = new Map();
  for (const line of String(text).split('\n')) {
    const colon = line.indexOf(':');
    if (colon < 0) continue;
    const name = line.slice(0, colon).trim();
    const rest = columns(line.slice(colon + 1));
    if (rest.length < 2 || rest[1] !== 'kB') continue;
    const amount = Number(rest[0]);
    if (!Number.isFinite(amount) || amount < 0) continue;
    values.set(name, amount * KB);
  }
  const field = (name) => {
    if (!values.has(name)) throw new Error(`meminfo-missing-${name}`);
    return values.get(name);
  };
  return { capacity: field('MemTotal'), availableCapacity: field('MemAvailable') };
}
