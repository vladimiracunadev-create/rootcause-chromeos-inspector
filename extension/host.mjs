// Adaptador de anfitrión para la modalidad «extensión MV3».
//
// Cada modalidad publica un `host.mjs` con esta misma forma, y `ui.mjs` no
// conoce otra cosa. Así el panel es idéntico en todas las modalidades y lo
// único que cambia es qué puede leer de verdad cada una.
//
// Contrato:
//   id            identificador de la modalidad (coincide con MODALITIES).
//   scope         alcance que escribirá la captura; null si no mide.
//   capabilities  { capture, verify, demo }.
//   runtime       { getPlatformInfo() }.
//   system        { cpu, memory, storage } con getInfo(), o null si no mide.
//   storage       { get(defaults), set(parcial) } persistente y local.

export default {
  id: 'extension',
  scope: null, // lo decide la captura al confirmar que la plataforma es `cros`.
  capabilities: { capture: true, verify: true, demo: true },
  runtime: { getPlatformInfo: () => chrome.runtime.getPlatformInfo() },
  system: chrome.system,
  storage: {
    get: (defaults) => chrome.storage.local.get(defaults),
    set: (partial) => chrome.storage.local.set(partial),
  },
};
