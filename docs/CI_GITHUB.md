# Integración continua

| Workflow | Cuándo corre | Qué hace |
|---|---|---|
| `ci.yml` | push a `main`, pull request y manual | Las puertas de calidad en una matriz de Node **20, 22 y 24**, construyendo las modalidades y abriendo sus paquetes |
| `release.yml` | tag `v*` | Puertas de calidad, coherencia de versión, las cuatro modalidades (extensión, PWA, Crostini y APK firmado), ZIP del código, `SHA256SUMS.txt` y publicación del release con sus notas |
| `apk.yml` | sólo manual | Construye y firma el APK sin publicar nada, y **falla** si la huella del certificado no es la de siempre |
| `deploy-landing.yml` | cambios en `landing/` y manual | Publica la página de producto en GitHub Pages, en dos jobs (subir y desplegar) |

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
- El release usa el `GITHUB_TOKEN` del workflow. Los únicos secretos propios
  son los de la clave de firma del APK: `ROOTCAUSE_ANDROID_KEYSTORE` (el
  almacén `.jks` en base64, una sola línea) y `ROOTCAUSE_ANDROID_KEYSTORE_PASS`
  (su contraseña, sin salto final). **Si faltan, el APK no se construye y el
  resto del release sale igual**: antes que un APK firmado con una clave
  desechable —que no podría actualizar al ya instalado— se prefiere ninguno.
- La clave nunca vive en el repositorio: `.gitignore` bloquea `*.jks`, `*.keystore`
  y `*.pass`. En el runner se escribe en `~/.rootcause/` y se borra al terminar,
  pase lo que pase.

## La clave de firma del APK

El original vive en la máquina del autor, en `~/.rootcause/`:
`android-release.jks` y `android-release.pass`. **Hay que respaldar los dos.**
Si se pierden, no se puede volver a generar la misma clave, y cualquier APK
futuro obligaría a desinstalar antes de actualizar.

El APK **no** es reproducible byte a byte como los demás paquetes: `aapt2`
cambia su salida entre versiones de build-tools. Lo invariable, y lo que decide
si una actualización es posible, es el certificado.

Huella del certificado en uso:
`03be528066783fea8b66a1feb38d2195329eac5478e2b8f8cad0df6de6a5ae7b`.

Para comprobar que el repositorio tiene esa misma clave, sin publicar nada:
**Actions → APK → Run workflow**. El workflow falla a propósito si la huella no
coincide.

Para cargarla o rotarla, desde la máquina que tiene el almacén:

```sh
base64 -w 0 ~/.rootcause/android-release.jks | gh secret set ROOTCAUSE_ANDROID_KEYSTORE
tr -d '

' < ~/.rootcause/android-release.pass | gh secret set ROOTCAUSE_ANDROID_KEYSTORE_PASS
```

Una rotación **cambia la huella**, así que obliga a desinstalar antes de
actualizar. Si llega a pasar, hay que decirlo en las notas de esa versión y
actualizar el valor por omisión de `apk.yml` y esta página.

## Réplica local

`scripts/ci-local.sh` y `scripts/ci-local.ps1` corren exactamente las mismas
puertas que la CI, sin instalar nada. `npm run ci` hace lo mismo.

El APK queda aparte, en `npm run build:apk`, porque es lo único que necesita
herramientas externas: el SDK de Android y un JDK. El script los busca por
`ANDROID_HOME` y `JAVA_HOME` y, si falta alguno, dice cuál.
