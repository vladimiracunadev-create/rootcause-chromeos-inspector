// Motor de reglas local. No hace E/S: recibe métricas y cobertura, devuelve
// hallazgos con id neutral al idioma, severidad, evidencia y recomendación.
// Los textos viven en `strings/`; aquí solo viajan ids y parámetros.

import { CONTAINER_OF, DEFAULT_THRESHOLDS, EXPECTED_SURFACES, SCOPE, SEVERITY_WEIGHT } from './config.mjs';

const PRESSURE_RULES = Object.freeze([
  { id: 'cpu-pressure', surface: 'cpu', metric: 'cpu_percent' },
  { id: 'memory-pressure', surface: 'memory', metric: 'memory_used_percent' },
]);

const percent = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100;

/**
 * Evalúa las reglas sobre una captura.
 *
 * Familias:
 *  - `cpu-pressure`, `memory-pressure`: presión de recursos contra umbrales.
 *  - `platform-unverified`: no se confirmó ChromeOS, así que no se capturó nada.
 *  - `container-not-host`: se midió un contenedor (Android o Crostini), que
 *    está aislado del anfitrión. Acompaña SIEMPRE a esas capturas para que
 *    nadie lea las cifras del contenedor como cifras del Chromebook.
 *  - `surface-unavailable`: audita al propio diagnóstico. Una superficie que
 *    debería leerse y falló convierte el informe en parcial; no es una amenaza.
 */
export function evaluate(metrics = {}, coverage = {}, limits = DEFAULT_THRESHOLDS, scope = SCOPE.UNVERIFIED) {
  const findings = [];
  let evaluated = 0;

  for (const rule of PRESSURE_RULES) {
    const value = metrics[rule.metric];
    if (!percent(value)) continue;
    evaluated += 1;
    if (value < limits.warning) continue;
    findings.push({
      id: rule.id,
      surface: rule.surface,
      severity: value >= limits.critical ? 'critical' : 'warning',
      params: { value, warning: limits.warning, critical: limits.critical },
    });
  }

  const container = CONTAINER_OF[scope] ?? null;

  if (container) {
    findings.push({
      id: 'container-not-host',
      surface: 'platform',
      severity: 'warning',
      params: { container, os: metrics.os ?? 'unknown' },
    });
  } else if (scope !== SCOPE.HOST) {
    findings.push({
      id: 'platform-unverified',
      surface: 'platform',
      severity: 'warning',
      params: { os: metrics.os ?? 'unknown' },
    });
  }

  if (container || scope === SCOPE.HOST) {
    for (const surface of EXPECTED_SURFACES) {
      if (coverage[surface]?.status !== 'unavailable') continue;
      findings.push({
        id: 'surface-unavailable',
        surface,
        severity: 'warning',
        params: { surface, reason: coverage[surface].reason },
      });
    }
  }

  const score = Math.min(100, findings.reduce((acc, f) => acc + (SEVERITY_WEIGHT[f.severity] ?? 0), 0));
  let verdict = 'unknown';
  if (findings.some((f) => f.severity === 'critical')) verdict = 'critical';
  else if (findings.some((f) => f.severity === 'warning')) verdict = 'warning';
  else if (evaluated > 0) verdict = 'normal';

  return { findings, verdict, score };
}

/** Catálogo de reglas publicado por el panel y por la documentación. */
export const RULES = Object.freeze([
  ...PRESSURE_RULES.map((r) => ({ id: r.id, surface: r.surface })),
  { id: 'platform-unverified', surface: 'platform' },
  { id: 'container-not-host', surface: 'platform' },
  { id: 'surface-unavailable', surface: 'coverage' },
]);
