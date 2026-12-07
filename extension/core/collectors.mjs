// Normalización de las lecturas de las APIs de Chrome.
// Ningún colector toca la red, el DOM de páginas ni identificadores de disco.

const finite = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;

/**
 * Uso de CPU entre dos muestras de `chrome.system.cpu.getInfo()`.
 * Lanza si la topología cambió o si el intervalo es inconsistente.
 */
export function cpuPercent(before, after) {
  if (!Array.isArray(before) || !Array.isArray(after)
    || before.length !== after.length || before.length === 0) {
    throw new Error('cpu-topology-changed');
  }
  let total = 0;
  let idle = 0;
  for (let i = 0; i < before.length; i += 1) {
    const a = before[i].usage;
    const b = after[i].usage;
    const dTotal = b.total - a.total;
    const dIdle = b.idle - a.idle;
    if (!finite(dTotal) || !finite(dIdle) || dIdle > dTotal) throw new Error('cpu-sample-invalid');
    total += dTotal;
    idle += dIdle;
  }
  if (total === 0) throw new Error('cpu-interval-empty');
  return Math.round((1000 * (total - idle)) / total) / 10;
}

/** Totales de memoria. No se enumeran procesos ni asignaciones. */
export function memoryInfo(info) {
  const capacity = info?.capacity;
  const available = info?.availableCapacity;
  if (!finite(capacity) || capacity === 0 || !finite(available) || available > capacity) {
    throw new Error('memory-invalid');
  }
  return {
    memory_total_bytes: capacity,
    memory_available_bytes: available,
    memory_used_percent: Math.round((1000 * (capacity - available)) / capacity) / 10,
  };
}

/**
 * Capacidad declarada por dispositivo.
 * `id` y `name` se descartan a propósito: identifican el hardware y no hacen
 * falta para un diagnóstico de presión de recursos.
 */
export function storageInfo(list) {
  if (!Array.isArray(list)) throw new Error('storage-invalid');
  return {
    storage_devices: list.map((device) => {
      if (!finite(device?.capacity)) throw new Error('storage-capacity-invalid');
      return { type: String(device.type), capacity_bytes: device.capacity };
    }),
  };
}

/** Plataforma del navegador. `cros` es la única que habilita la captura. */
export function platformInfo(info) {
  if (typeof info?.os !== 'string' || typeof info?.arch !== 'string') {
    throw new Error('platform-invalid');
  }
  return { os: info.os, architecture: info.arch };
}
