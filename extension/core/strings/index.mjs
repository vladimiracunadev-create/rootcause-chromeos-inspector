import es from './es.mjs';
import en from './en.mjs';

export const LOCALES = Object.freeze({ es, en });
export const DEFAULT_LOCALE = 'es';

/** Tabla de textos para un idioma; vuelve al español si el código no existe. */
export function strings(code) {
  return LOCALES[code] ?? LOCALES[DEFAULT_LOCALE];
}

/** Texto de un hallazgo: título, evidencia y recomendación ya resueltos. */
export function describeFinding(finding, code = DEFAULT_LOCALE) {
  const table = strings(code).findings[finding.id];
  if (!table) {
    return { title: finding.id, evidence: JSON.stringify(finding.params ?? {}), recommendation: '' };
  }
  return {
    title: table.title,
    evidence: table.evidence(finding.params ?? {}),
    recommendation: table.recommendation,
  };
}
