// RootCause ChromeOS Inspector — configuración del motor de reglas.
// Fuente canónica de umbrales, pesos de puntaje y superficies declaradas.

export const SCHEMA_VERSION = '0.1';
export const PRODUCT = 'rootcause-chromeos-inspector';
export const PRODUCT_VERSION = '0.1.0';

/** Umbrales por defecto, editables desde la pestaña Configuración. */
export const DEFAULT_THRESHOLDS = Object.freeze({ warning: 80, critical: 95 });

/** Capturas conservadas en `chrome.storage.local`. */
export const HISTORY_LIMIT = 100;

/** Milisegundos entre las dos muestras de CPU. */
export const CPU_SAMPLE_MS = 250;

/** Peso de cada severidad en el puntaje acumulativo 0-100. */
export const SEVERITY_WEIGHT = Object.freeze({ warning: 15, critical: 35 });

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

/** Superficies que sí deberían leerse en un ChromeOS verificado. */
export const EXPECTED_SURFACES = Object.freeze(['cpu', 'memory', 'storage']);

/** Valida y normaliza un par de umbrales. */
export function thresholds(warning, critical) {
  const ok = Number.isInteger(warning) && Number.isInteger(critical)
    && warning >= 1 && critical <= 100 && warning < critical;
  if (!ok) throw new Error('thresholds-invalid');
  return { warning, critical };
}
