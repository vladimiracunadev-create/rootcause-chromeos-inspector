// Adaptador de anfitrión para la modalidad «app Android (APK)».
//
// En ChromeOS las apps de Android corren en un contenedor (ARCVM) aislado del
// anfitrión. /proc dentro del contenedor describe el contenedor. El adaptador
// declara `scope: SCOPE.ANDROID`, con lo que cada captura sale firmada con el
// hallazgo `container-not-host`.
//
// Las lecturas llegan por el puente nativo `RootCauseContainer`, que la
// actividad inyecta. Si el puente no está (por ejemplo al abrir estos mismos
// ficheros en un navegador), la modalidad se degrada a verificador y lo dice.

import { SCOPE } from '../../extension/core/config.mjs';
import { parseMeminfo, parseProcStat } from '../../extension/core/procfs.mjs';

const bridge = globalThis.RootCauseContainer ?? null;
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
  id: 'android',
  scope: SCOPE.ANDROID,
  capabilities: { capture: bridge !== null, verify: true, demo: true },
  runtime: {
    getPlatformInfo: async () => {
      if (!bridge) throw new Error('android-bridge-missing');
      return { os: 'android', arch: String(bridge.architecture()) };
    },
  },
  system: {
    cpu: { getInfo: async () => parseProcStat(bridge.procStat()) },
    memory: { getInfo: async () => parseMeminfo(bridge.meminfo()) },
    storage: {
      // Capacidad del almacenamiento del contenedor. No se enumeran discos ni
      // identificadores: desde aquí no son observables.
      getInfo: async () => [{ type: 'container-data', capacity: Number(bridge.storageCapacity()) }],
    },
  },
  storage: {
    get: async (defaults = {}) => ({ ...defaults, ...read() }),
    set: async (partial) => {
      globalThis.localStorage?.setItem(KEY, JSON.stringify({ ...read(), ...partial }));
    },
  },
};
