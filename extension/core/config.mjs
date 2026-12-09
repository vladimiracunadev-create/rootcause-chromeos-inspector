// RootCause ChromeOS Inspector — configuración del motor de reglas.
// Fuente canónica de umbrales, pesos de puntaje y superficies declaradas.

export const SCHEMA_VERSION = '0.2';
export const PRODUCT = 'rootcause-chromeos-inspector';
export const PRODUCT_VERSION = '0.3.0';

/** Umbrales por defecto, editables desde la pestaña Configuración. */
export const DEFAULT_THRESHOLDS = Object.freeze({ warning: 80, critical: 95 });

/** Capturas conservadas en el almacenamiento local de la modalidad. */
export const HISTORY_LIMIT = 100;

/** Milisegundos entre las dos muestras de CPU. */
export const CPU_SAMPLE_MS = 250;

/** Peso de cada severidad en el puntaje acumulativo 0-100. */
export const SEVERITY_WEIGHT = Object.freeze({ warning: 15, critical: 35 });

/**
 * Alcance de una captura. Identifica QUÉ se midió, no sólo si salió bien.
 *  - HOST: ChromeOS confirmado por las APIs del navegador. Es el único alcance
 *    en el que las cifras describen el Chromebook.
 *  - CROSTINI / ANDROID: se midió el contenedor, que está aislado del
 *    anfitrión. Las cifras describen el contenedor y nada más.
 */
export const SCOPE = Object.freeze({
  HOST: 'chromeos-browser-api',
  FOREIGN: 'non-chromeos-browser-api',
  UNVERIFIED: 'platform-unverified',
  CROSTINI: 'crostini-container-procfs',
  ANDROID: 'android-container-procfs',
});

/** Alcance de contenedor → nombre del contenedor. */
export const CONTAINER_OF = Object.freeze({
  [SCOPE.CROSTINI]: 'crostini',
  [SCOPE.ANDROID]: 'android',
});

/** Contenedor → superficie de cobertura que le corresponde. */
export const CONTAINER_SURFACE = Object.freeze({ crostini: 'linux', android: 'android' });

/**
 * Superficies que esta edición NO puede observar y por qué.
 * Se declaran siempre para que un veredicto limpio no se lea como certificado.
 */
export const UNOBSERVABLE_SURFACES = Object.freeze({
  processes: 'no-host-process-api',
  security: 'no-kernel-or-audit-access',
  network: 'no-traffic-inspection',
  android: 'android-container-isolated',
  linux: 'crostini-container-isolated',
  battery: 'no-battery-health-api',
});

/**
 * Métrica → superficie de cobertura que explica su ausencia.
 *
 * El panel recorre ESTA lista, no las métricas que llegaron: una métrica que
 * falta tiene que aparecer como NO OBSERVABLE con su motivo. Si sólo se
 * pintara lo recibido, un informe incompleto se leería como completo.
 */
export const METRIC_SURFACE = Object.freeze({
  os: 'platform',
  architecture: 'platform',
  logical_cpu: 'cpu',
  cpu_percent: 'cpu',
  memory_total_bytes: 'memory',
  memory_available_bytes: 'memory',
  memory_used_percent: 'memory',
});

/** Superficies que sí deberían leerse en un alcance que mide. */
export const EXPECTED_SURFACES = Object.freeze(['cpu', 'memory', 'storage']);

/**
 * Modalidades publicadas y qué mide cada una.
 * El panel la imprime en Acerca: la lista es parte del contrato de honestidad,
 * no material de marketing. `measures` es lo único que esa modalidad puede
 * afirmar; `scope` es el alcance que escribirá en el JSON exportado.
 */
export const MODALITIES = Object.freeze([
  Object.freeze({
    id: 'extension', artifact: 'extension-v{v}.zip', scope: SCOPE.HOST,
    measures: 'chromeos-host', capture: true, verify: true,
  }),
  Object.freeze({
    id: 'pwa', artifact: 'pwa-v{v}.zip', scope: null,
    measures: 'nothing-viewer-only', capture: false, verify: true,
  }),
  Object.freeze({
    id: 'android', artifact: 'android-v{v}.apk', scope: SCOPE.ANDROID,
    measures: 'android-container', capture: true, verify: true,
  }),
  Object.freeze({
    id: 'crostini', artifact: 'crostini-v{v}.deb', scope: SCOPE.CROSTINI,
    measures: 'crostini-container', capture: true, verify: true,
  }),
]);

/** Valida y normaliza un par de umbrales. */
export function thresholds(warning, critical) {
  const ok = Number.isInteger(warning) && Number.isInteger(critical)
    && warning >= 1 && critical <= 100 && warning < critical;
  if (!ok) throw new Error('thresholds-invalid');
  return { warning, critical };
}
