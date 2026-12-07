# Política de seguridad

## Versiones mantenidas

| Versión | Estado |
|---|---|
| 0.1.x | Mantenida (sin validación en hardware ChromeOS real) |

## Reportar un problema

Usa los **Security Advisories** privados de este repositorio
([Security → Report a vulnerability](https://github.com/vladimiracunadev-create/rootcause-chromeos-inspector/security/advisories/new)).
No abras una issue pública para una vulnerabilidad.

**No adjuntes datos reales**: ni informes de tus equipos, ni secretos, ni
identificadores. Un caso reproducible con datos sintéticos es suficiente y es
preferible.

Respuesta esperada: acuse en unos días. Este proyecto lo mantiene una persona,
sin SLA y sin supervisión continua.

## Superficie de ataque

- La extensión **no solicita root**, no modifica el sistema y no se comunica con
  ningún servicio externo. La CSP fija `connect-src 'none'`.
- No tiene permisos de host, content scripts ni recursos accesibles desde la web.
- No hay dependencias de terceros: ni de runtime ni de desarrollo.
- Las acciones de GitHub están pinneadas a commit SHA, con permisos mínimos.

## Lo que esta política NO promete

- **No hay firma digital del autor** de los informes ni CRX firmado.
- **No hay auditoría independiente.** El guardián de «solo local» es una
  comprobación estática del repositorio, no una auditoría de seguridad.
- **No hay supervisión continua** de la extensión instalada.
- Los informes son **diagnósticos heurísticos**, no pruebas de intrusión ni
  evidencia pericial por sí solos.

## Antes de compartir evidencia

Un informe exportado contiene metadatos de tu equipo (arquitectura, CPU lógicas,
capacidad de discos). No contiene identificadores de hardware, pero **revísalo
antes de enviárselo a nadie**.
