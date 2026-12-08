// Adaptador de anfitrión para la modalidad «paquete Linux para Crostini».
//
// Dentro de Crostini sólo existe el contenedor. /proc describe el contenedor,
// no el ChromeOS anfitrión, y no hay ninguna vía para cruzar ese límite. El
// adaptador declara `scope: SCOPE.CROSTINI`, con lo que cada captura sale
// firmada con el hallazgo `container-not-host`.

import { mkdirSync, readFileSync, statfsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { SCOPE } from '../../extension/core/config.mjs';
import { parseMeminfo, parseProcStat } from '../../extension/core/procfs.mjs';

const readFile = (path) => readFileSync(path, 'utf8');

export default {
  id: 'crostini',
  scope: SCOPE.CROSTINI,
  capabilities: { capture: true, verify: true, demo: true },
  runtime: {
    getPlatformInfo: async () => ({ os: process.platform, arch: process.arch }),
  },
  system: {
    cpu: {
      getInfo: async () => parseProcStat(readFile('/proc/stat')),
    },
    memory: { getInfo: async () => parseMeminfo(readFile('/proc/meminfo')) },
    storage: {
      // Capacidad de la raíz del contenedor. No se enumeran discos físicos ni
      // identificadores: desde aquí no son observables, y tampoco hacen falta.
      getInfo: async () => {
        const stat = statfsSync('/');
        return [{ type: 'container-root', capacity: stat.blocks * stat.bsize }];
      },
    },
  },
  // Estado local del contenedor. Un fichero bajo XDG, no una base de datos:
  // la CLI exporta el informe y no guarda nada más por su cuenta.
  storage: {
    get: async (defaults = {}) => {
      try {
        return { ...defaults, ...JSON.parse(readFile(statePath())) };
      } catch (error) {
        return { ...defaults };
      }
    },
    set: async (partial) => {
      const path = statePath();
      let current = {};
      try { current = JSON.parse(readFile(path)); } catch (error) { current = {}; }
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, JSON.stringify({ ...current, ...partial }, null, 2), 'utf8');
    },
  },
};

function statePath() {
  const base = process.env.XDG_STATE_HOME
    || join(process.env.HOME ?? '.', '.local', 'state');
  return join(base, 'rootcause-chromeos-inspector', 'estado.json');
}
