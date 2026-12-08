## Cuatro modalidades, y qué mide cada una

Este release entrega cuatro formatos que **sí** corren en un Chromebook.
**Sólo uno de ellos mide el Chromebook.**

| Modalidad | Artefacto | Qué mide |
|---|---|---|
| **Extensión MV3** | `…-extension-…zip` | **El ChromeOS anfitrión**: CPU, RAM, capacidad, plataforma |
| App web instalable (PWA) | `…-pwa-…zip` | Nada del equipo. Verifica evidencia y abre la demostración |
| App Android (APK) | `…-android-….apk` | **El contenedor Android**, aislado del anfitrión |
| Paquete Linux (Crostini) | `…-crostini-….deb` / `.tar.gz` | **El contenedor Linux**, aislado del anfitrión |

ChromeOS corre Android y Linux en contenedores aislados del sistema anfitrión y
desde dentro no hay forma de leerlo. Por eso toda captura hecha en un
contenedor sale con el hallazgo **`container-not-host`** incorporado, declara
`chromeos_host` como no observable y **nunca** da veredicto `normal`.

**No se publica un `.aab`.** Un Android App Bundle no se instala en ningún
equipo: es el formato de subida a Google Play, que genera los APK a partir de
él. Este producto no se distribuye por Play, así que un `.aab` sería un fichero
que nadie podría usar.

Detalle y pasos de instalación:
[`docs/MODALIDADES.md`](../blob/main/docs/MODALIDADES.md)

## Antes de nada: verificar las sumas

```sh
sha256sum -c SHA256SUMS.txt
```

## Instalar la extensión — la que mide el Chromebook

1. Descargar `rootcause-chromeos-inspector-extension-<versión>.zip`.
2. Descomprimirlo desde la aplicación **Archivos**.
3. `chrome://extensions` → activar **Modo de desarrollador** (el de extensiones).
4. **Cargar descomprimida** → la carpeta descomprimida, la que contiene
   `manifest.json` en su raíz.
5. Abrir RootCause y pulsar **Capturar** (`F5`).

## Instalar las demás

- **PWA**: servir los ficheros del ZIP desde cualquier origen `https`, o abrir
  la página del producto, y usar **Instalar** en la barra de direcciones.
- **APK**: con el entorno de Linux y la depuración por ADB activados →
  `adb connect 100.115.92.2:5555` y `adb install …apk`. El APK va firmado con
  una clave propia del proyecto, no con una de Google Play.
- **Crostini**: `sudo apt install -y nodejs` y `sudo dpkg -i …deb`. Después,
  `rootcause-chromeos capturar --salida informe.json`.

## Verificar evidencia: lo que hacen las cuatro

Cualquiera de las cuatro recalcula la huella SHA-256 del JSON canónico de un
informe y la compara con la declarada, de modo que detecta cualquier edición
posterior. Un informe capturado con la extensión puede comprobarse desde la
PWA, desde el APK o desde la CLI: verificar no requiere leer el equipo.

## Qué se verificó antes de publicar

- Las puertas de calidad en Node 20, 22 y 24, con todas las pruebas unitarias.
- Cada artefacto **abierto y contado** por `scripts/check-packages.mjs`: que el
  ZIP de la extensión lleve el manifiesto en su raíz con los permisos exactos,
  que el service worker de la PWA precargue justo los ficheros entregados, que
  el `.deb` tenga sus tres miembros en orden y sus ficheros ejecutables, y que
  el APK traiga `classes.dex`, el panel completo y `resources.arsc` sin
  comprimir.
- La firma del APK, con `apksigner verify` (esquemas v2 y v3).

## Qué NO se verificó

**Nada se ha ejecutado en un Chromebook físico.** Ni la instalación de la
extensión, ni `adb install`, ni `dpkg`, ni la instalación de la PWA desde
Chrome, ni la lectura de `/proc` dentro de ARCVM o de Crostini reales.

Mientras [`docs/VALIDACION.md`](../blob/main/docs/VALIDACION.md) siga con
pendientes, este proyecto **no declara soporte certificado**. Tampoco hay
publicación en la Chrome Web Store ni en Google Play.

## Límites que conviene leer antes de instalar

Esto **no es un antivirus**. No detecta malware, procesos del anfitrión, red,
kernel ni integridad del arranque: ninguna de las cuatro modalidades tiene
acceso a esas superficies. **Una CPU y una RAM normales no certifican que el
equipo esté seguro.**

→ [`docs/DETECCION_AMENAZAS.md`](../blob/main/docs/DETECCION_AMENAZAS.md) ·
[`docs/LIMITACIONES.md`](../blob/main/docs/LIMITACIONES.md)

---
