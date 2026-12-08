# Integración continua

| Workflow | Cuándo corre | Qué hace |
|---|---|---|
| `ci.yml` | push a `main`, pull request y manual | Las puertas de calidad en una matriz de Node **20, 22 y 24**, construyendo las modalidades y abriendo sus paquetes |
| `release.yml` | tag `v*` | Puertas de calidad, coherencia de versión, las cuatro modalidades (extensión, PWA, Crostini y APK firmado), ZIP del código, `SHA256SUMS.txt` y publicación del release con sus notas |
| `deploy-landing.yml` | cambios en `landing/` y manual | Publica la página de producto en GitHub Pages |

## Garantías del release

El workflow **falla antes de publicar** si:

- alguna puerta de calidad no pasa;
- el tag no coincide con `VERSION` (`v0.2.0` ↔ `0.2.0`);
- el manifiesto o `package.json` no declaran esa misma versión
  (lo comprueba el guardián de «solo local»).

Los artefactos salen con su `SHA256SUMS.txt` para que cualquiera verifique la
descarga antes de instalarla.

## Seguridad del pipeline

- Todas las acciones están **pinneadas a commit SHA**, con su tag en comentario.
- Permisos mínimos por workflow: `contents: read` en CI, `contents: write` solo
  en release, y los de Pages solo en la landing.
- El release usa el `GITHUB_TOKEN` del workflow. El único secreto propio es la
  clave de firma del APK (`ROOTCAUSE_ANDROID_KEYSTORE` y
  `ROOTCAUSE_ANDROID_KEYSTORE_PASS`). **Si no está, el APK no se construye y el
  resto del release sale igual**: antes que un APK firmado con una clave
  desechable —que no podría actualizar al ya instalado— se prefiere ninguno.
  La clave nunca vive en el repositorio; `.gitignore` bloquea `*.jks` y
  `*.pass`.

## Réplica local

`scripts/ci-local.sh` y `scripts/ci-local.ps1` corren exactamente las mismas
puertas que la CI, sin instalar nada. `npm run ci` hace lo mismo.

El APK queda aparte, en `npm run build:apk`, porque es lo único que necesita
herramientas externas: el SDK de Android y un JDK. El script los busca por
`ANDROID_HOME` y `JAVA_HOME` y, si falta alguno, dice cuál.
