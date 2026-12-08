// Adaptador de anfitrión para la modalidad «app web instalable (PWA)».
//
// Una página web no tiene acceso a `chrome.system.*`: eso sólo existe para una
// extensión. Por eso esta modalidad NO mide el equipo y lo dice en voz alta.
// Lo que sí puede hacer, y hace, es verificar la huella de una evidencia
// exportada por otra modalidad y abrir la captura de demostración.

const KEY = 'rootcause-chromeos-inspector';

const read = () => {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    const value = raw ? JSON.parse(raw) : {};
    return value && typeof value === 'object' ? value : {};
  } catch (error) {
    return {};
  }
};

export default {
  id: 'pwa',
  scope: null,
  capabilities: { capture: false, verify: true, demo: true },
  // Se declara para cumplir el contrato; esta modalidad nunca llega a usarlo.
  runtime: { getPlatformInfo: async () => { throw new Error('no-extension-api'); } },
  system: null,
  storage: {
    get: async (defaults = {}) => ({ ...defaults, ...read() }),
    set: async (partial) => {
      globalThis.localStorage?.setItem(KEY, JSON.stringify({ ...read(), ...partial }));
    },
  },
};
