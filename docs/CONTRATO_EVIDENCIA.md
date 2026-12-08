# Contrato de evidencia 0.2

## Forma del informe

```json
{
  "schema_version": "0.2",
  "product": "rootcause-chromeos-inspector",
  "version": "0.2.0",
  "captured_at": "2026-01-01T12:00:00.000Z",
  "source": "live",
  "scope": "chromeos-browser-api",
  "coverage": {
    "platform": { "status": "available",   "reason": "local-api-readable" },
    "cpu":      { "status": "available",   "reason": "local-api-readable" },
    "memory":   { "status": "available",   "reason": "local-api-readable" },
    "storage":  { "status": "partial",     "reason": "capacity-only-no-free-space" },
    "processes":{ "status": "unavailable", "reason": "no-host-process-api" },
    "security": { "status": "unavailable", "reason": "no-kernel-or-audit-access" },
    "network":  { "status": "unavailable", "reason": "no-traffic-inspection" },
    "android":  { "status": "unavailable", "reason": "android-container-isolated" },
    "linux":    { "status": "unavailable", "reason": "crostini-container-isolated" },
    "battery":  { "status": "unavailable", "reason": "no-battery-health-api" }
  },
  "metrics": {
    "os": "cros",
    "architecture": "x86-64",
    "logical_cpu": 4,
    "cpu_percent": 96.8,
    "memory_total_bytes": 8589934592,
    "memory_available_bytes": 1073741824,
    "memory_used_percent": 87.5,
    "storage_devices": [{ "type": "fixed", "capacity_bytes": 63753420800 }]
  },
  "findings": [
    {
      "id": "cpu-pressure",
      "surface": "cpu",
      "severity": "critical",
      "params": { "value": 96.8, "warning": 80, "critical": 95 }
    }
  ],
  "verdict": "critical",
  "score": 50,
  "assessment": "partial",
  "fingerprint": {
    "algorithm": "sha-256",
    "value": "…64 caracteres hexadecimales…"
  }
}
```


## Capturas hechas dentro de un contenedor

Las modalidades Android y Crostini corren en contenedores aislados del
ChromeOS anfitrión, así que sus cifras describen el contenedor. El contrato lo
deja escrito en tres sitios a la vez, para que no dependa de que alguien lea
una nota:

1. `scope` vale `android-container-procfs` o `crostini-container-procfs`.
2. `source` vale `container`.
3. `findings` incluye **siempre** `container-not-host`, con severidad
   `warning`. Por eso una captura de contenedor **nunca** da veredicto
   `normal`.

Además la cobertura se invierte respecto de la extensión:

```json
"coverage": {
  "android":       { "status": "partial",     "reason": "android-container-self-readable" },
  "chromeos_host": { "status": "unavailable", "reason": "container-cannot-read-chromeos-host" }
}
```

`chromeos_host` sólo aparece en capturas de contenedor: en la extensión el
anfitrión **es** lo que se mide, y no procede declararlo como hueco.

## Verificar un informe

Cualquier modalidad recalcula la huella del JSON canónico y la compara con la
declarada. `verifyExport()` devuelve:

| `status` | Significado |
|---|---|
| `intact` | La huella recalculada coincide: el informe no se editó |
| `altered` | No coincide: el informe se editó después de exportarse |
| `invalid` | No es un informe de este producto, o no trae huella |

Con `invalid`, `reason` dice por qué: `not-a-report-object`, `foreign-product`
o `fingerprint-missing`.

En la CLI de Crostini el código de salida es `0` íntegro, `2` alterado y `1`
ilegible o ajeno.

## Campos

| Campo | Valores | Significado |
|---|---|---|
| `schema_version` | `"0.2"` | Versión de este contrato, no del producto |
| `source` | `live` · `container` · `demo` | `container` marca una captura hecha dentro de Android o Crostini; `demo` marca la de ejemplo, que nunca es evidencia |
| `scope` | `chromeos-browser-api` · `non-chromeos-browser-api` · `platform-unverified` · `crostini-container-procfs` · `android-container-procfs` | Dónde se capturó. Los dos últimos describen un **contenedor**, no el Chromebook |
| `coverage[s].status` | `available` · `partial` · `unavailable` | Qué se pudo mirar de cada superficie |
| `coverage[s].reason` | código estable | Por qué; los textos viven en `core/strings/` |
| `findings[].id` | id estable | Neutral al idioma, comparable entre equipos |
| `findings[].params` | objeto | Datos crudos del hallazgo; el texto se renderiza en el panel |
| `verdict` | `normal` · `warning` · `critical` · `unknown` | Máximo de severidad de los hallazgos |
| `score` | 0-100 | Suma acumulativa de pesos, acotada |
| `assessment` | `complete` · `partial` | En esta edición es **siempre** `partial` |

## La huella

`fingerprint` se calcula sobre el **JSON canónico** del informe sin el propio
campo `fingerprint`: claves ordenadas alfabéticamente en todo el árbol, sin
espacios. Así la misma captura produce siempre la misma huella, y cualquier
edición posterior la rompe.

```js
import { fingerprint } from './extension/core/snapshot.mjs';
const { fingerprint: declared, ...rest } = JSON.parse(informe);
console.log(await fingerprint(rest) === declared.value);
```

La huella prueba **integridad**, no autoría: no hay firma digital del autor.
Para cadena de custodia, conserva el original y su hash por un canal aparte.

## Reglas del contrato

- `normal` describe **las reglas evaluadas**, nunca certifica seguridad.
- Una superficie no observable **no equivale** a ausencia de riesgo.
- Las unidades van en el nombre del campo (`_bytes`, `_percent`).
- Los ids de regla y los códigos de motivo son estables entre versiones menores.
- La compatibilidad con importadores de otras ediciones de RootCause **no está
  verificada** todavía.
