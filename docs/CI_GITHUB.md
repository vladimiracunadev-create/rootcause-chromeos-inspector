# Integración continua

| Workflow | Cuándo corre | Qué hace |
|---|---|---|
| `ci.yml` | push a `main`, pull request y manual | Las cuatro puertas de calidad en una matriz de Node **20, 22 y 24** |
| `release.yml` | tag `v*` | Puertas de calidad, coherencia de versión, ZIP de la extensión, ZIP del código, `SHA256SUMS.txt` y publicación del release con sus notas |
| `deploy-landing.yml` | cambios en `landing/` y manual | Publica la página de producto en GitHub Pages |

## Garantías del release

El workflow **falla antes de publicar** si:

- alguna puerta de calidad no pasa;
- el tag no coincide con `VERSION` (`v0.1.0` ↔ `0.1.0`);
- el manifiesto o `package.json` no declaran esa misma versión
  (lo comprueba el guardián de «solo local»).

Los artefactos salen con su `SHA256SUMS.txt` para que cualquiera verifique la
descarga antes de instalarla.

## Seguridad del pipeline

- Todas las acciones están **pinneadas a commit SHA**, con su tag en comentario.
- Permisos mínimos por workflow: `contents: read` en CI, `contents: write` solo
  en release, y los de Pages solo en la landing.
- No hay secretos propios: el release usa el `GITHUB_TOKEN` del workflow.

## Réplica local

`scripts/ci-local.sh` y `scripts/ci-local.ps1` corren exactamente las mismas
cuatro puertas que la CI, sin instalar nada.
