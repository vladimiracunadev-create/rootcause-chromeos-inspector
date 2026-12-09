# Pruebas y puertas de calidad

Cuatro puertas, ninguna dependencia, todas reproducibles en local.

```sh
sh scripts/ci-local.sh      # Linux · macOS · Git Bash
./scripts/ci-local.ps1      # PowerShell
```

| Puerta | Comando | Qué garantiza |
|---|---|---|
| Sintaxis | `node scripts/check-syntax.mjs` | Todo el JS compila y todos los JSON versionados parsean |
| Solo local | `node scripts/check-local-only.mjs` | Permisos exactos, CSP cerrada, cero red, cero dependencias, versiones coherentes |
| Iconos | `node scripts/make-icons.mjs --check` | Los PNG versionados coinciden byte a byte con su generador |
| Pruebas | `node --test` | 71 pruebas unitarias sobre colectores, reglas, contrato, contenedores, /proc, empaquetado, idiomas, ventana del panel y cobertura de métricas |
| Artefactos | `npm run build && npm run check:packages` | 17 comprobaciones abriendo los paquetes ya construidos |

## Qué cubren las pruebas

| Archivo | Cubre |
|---|---|
| `tests/collectors.test.mjs` | Cálculo de CPU por intervalo, memoria, descarte de identificadores de disco y rechazo de datos inválidos |
| `tests/rule_engine.test.mjs` | Severidades, umbrales personalizados, puntaje acotado, `surface-unavailable` y `platform-unverified` |
| `tests/snapshot.test.mjs` | Captura simulada, cobertura declarada, JSON canónico, huella SHA-256 y detección de manipulación, historial acotado |
| `tests/strings.test.mjs` | Que ES y EN cubran cada regla y cada motivo, con la misma estructura de claves |
| `tests/containers.test.mjs` | Capturas desde Android y Crostini: alcance, `container-not-host`, anfitrión declarado como no observable, verificación de informes y catálogo de modalidades |
| `tests/procfs.test.mjs` | Lectura de `/proc/stat` y `/proc/meminfo` con muestras reales, y que un `/proc` ilegible lance en vez de devolver cifras inventadas |
| `tests/archive.test.mjs` | Que los empaquetadores propios de ZIP, TAR y AR produzcan el mismo byte en dos builds, y que respeten los formatos que esperan Chrome, Android y dpkg |

La puerta de artefactos existe porque una build puede salir en verde y entregar
un paquete vacío, con rutas del repositorio dentro o con un service worker que
precarga ficheros que no viajan: `scripts/check-packages.mjs` abre cada ZIP,
cada `.deb` y el APK y cuenta lo que llevan dentro.

Las pruebas inyectan un `chrome` simulado: **no hacen falta Chrome ni un
Chromebook** para correrlas enteras.

## Qué NO cubren

Pruebas de interfaz, de extremo a extremo en dispositivo y de las APIs reales de
ChromeOS. Ese hueco está declarado en [VALIDACION.md](VALIDACION.md) y en las notas de
cada release: lo que se verifica antes de publicar es que el artefacto cargue,
capture y exporte, no que lo haga sobre un Chromebook.
