# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/)
y versionado según [SemVer](https://semver.org/lang/es/).

## [0.3.0] — La extensión se usa como una aplicación

Esta versión no cambia **qué** mide el producto ni añade una sola métrica: el
motor de captura, las reglas, el contrato de evidencia y las cuatro
modalidades son los mismos. Cambia **cómo se usa** en un Chromebook.

### Añadido

- **Ventana propia para la extensión.** El icono abre el panel en una ventana
  independiente (`chrome.windows.create` con `type: "popup"`), redimensionable
  y maximizable, de 1180×680 para que entre completa en una pantalla de 14
  pulgadas a 1366×768. **No hace falta ningún permiso nuevo**: el permiso
  `tabs`, que no se pide, sólo gobierna el acceso a la URL y al título de las
  pestañas del usuario, y no se necesita para abrir una página propia.
  - Un segundo clic **enfoca la ventana abierta** en vez de abrir otra, y al
    enfocarla no se toca su tamaño ni se la saca de maximizada.
  - El id de la ventana se guarda en `storage.session`, no en una variable:
    el service worker de MV3 se detiene cuando está inactivo. Si el id ya no
    corresponde a ninguna ventana —porque se cerró mientras el worker dormía—
    se descarta y se abre una nueva.
  - Si la ventana propia no está disponible, el panel **se abre igual en una
    pestaña**. Es peor experiencia, pero el mismo diagnóstico.
  - `extension/panel_window.mjs` concentra esa lógica y se prueba con un doble
    del navegador: 13 pruebas cubren creación, reutilización, id caduco,
    cierre, reinicio del navegador y fallo de cada API.
- **Métricas que faltan aparecen como `NO OBSERVABLE`**, con el motivo que
  declaró la cobertura, tanto en Resumen como en Recursos y en la CLI de
  Crostini. El panel recorre la lista de métricas esperadas
  (`METRIC_SURFACE`), no sólo las que llegaron: si sólo pintara lo recibido,
  un informe incompleto se leería como completo.
- **Barras de presión** para CPU y RAM, con el color de la severidad que ya
  decidió el motor. Son `<progress>` nativos: no necesitan estilo en línea
  —que la CSP `style-src 'self'` bloquearía— y el navegador ya sabe exponerlos.
- **Errores en lenguaje llano.** Los códigos del motor (`cpu-sample-invalid`,
  `meminfo-missing-…`, `thresholds-invalid`…) se traducen a una frase en los
  dos idiomas, sin perder el código, que es lo que sirve para reportarlos.
- **Navegación por teclado** en la barra lateral con flechas, Inicio y Fin.
- **Iconos de 192 y 512 px.** Chrome no ofrece instalar una aplicación web sin
  un icono de 192 px o mayor: **la PWA no era instalable como se documentaba.**
  El generador los dibuja a cualquier tamaño, así que no hubo que añadir otro
  juego de iconos.
- La app Android declara `android.hardware.touchscreen` como **no obligatoria**
  —lo que marca la app como apta para un equipo de teclado y ratón— y un
  `<layout>` con el mismo tamaño de ventana que la extensión. No es un permiso.

### Corregido

- La CLI de Crostini **se niega a capturar fuera de Linux**. Antes leía el
  disco del sistema donde corriera y lo etiquetaba como «contenedor Crostini»:
  una atribución falsa.
- En Recursos convivían tres tarjetas llamadas «RAM total», «RAM disponible» y
  «RAM». Ahora el porcentaje se llama «RAM en uso» y «CPU en uso».
- Las cifras usan el separador decimal del idioma activo (`5,72 GiB` en
  español, `5.72 GiB` en inglés) en vez de forzar el punto.
- Cambiar de idioma ya no expulsa del teclado a quien navega con él: la
  sección enfocada conserva el foco al rehacerse la lista.

### Cambiado

- El service worker de la extensión es un **módulo ES** (`"type": "module"`),
  para poder separar la lógica de la ventana en un fichero propio y probarla.
- La barra lateral y el contenido se desplazan por separado, con la barra de
  herramientas pegada arriba: capturar y exportar no se pierden al bajar por
  un informe largo.
- El manifiesto de la PWA declara `id` estable y `launch_handler`
  `navigate-existing`, para que abrirla desde el lanzador enfoque la ventana
  ya abierta en lugar de abrir otra.
- La hoja de estilos añade puntos de corte para ventana estrecha (≤1000 px) y
  ventana baja (≤560 px de alto), además del de pantalla angosta que ya había.

### Comprobaciones nuevas

- `tests/panel_window.test.mjs` (13) y `tests/coverage_contract.test.mjs` (6).
  **71 pruebas** en total.
- El guardián «solo local» exige que ninguna `<uses-feature>` del APK sea
  obligatoria, para que la app siga pudiendo instalarse en un Chromebook.
- `check-packages.mjs` exige que la PWA lleve un icono de 192 px o mayor.

### Alcance que NO cambia

Lo que el producto puede y no puede ver es idéntico al de 0.2.0. Sigue sin
poder leer procesos del anfitrión, kernel, red, batería ni el espacio libre de
los discos —la única API de Chrome que informa el espacio libre,
`system.storage.getAvailableCapacity`, **sigue siendo de canal Dev** y no
existe en el canal estable—, y una captura de contenedor sigue sin poder
juzgar el Chromebook.

## [0.2.0] — Cuatro modalidades para un Chromebook

### Añadido

- **Tres modalidades nuevas**, además de la extensión MV3, todas con el mismo
  panel y el mismo motor de reglas:
  - **App web instalable (PWA)**: se instala desde Chrome en el lanzador de
    ChromeOS, sin modo desarrollador. No mide el equipo —una página web no
    tiene `chrome.system.*`— y lo declara: verifica evidencia y abre la
    demostración. Funciona sin conexión; su service worker precarga la app y
    después sirve sólo desde la caché, respondiendo 503 a lo que no estuviera
    precargado en vez de salir a la red.
  - **App Android (APK)**: WebView con intercepción propia de recursos, sin
    `androidx` ni ninguna otra dependencia. **No declara un solo permiso de
    Android**: sin `INTERNET` no puede hablar con la red. Mide el contenedor
    Android leyendo `/proc` por un puente nativo de sólo lectura.
  - **Paquete Linux para Crostini** (`.deb` y `.tar.gz`): CLI en español con
    `capturar`, `verificar` y `modalidades`. Mide el contenedor Linux.
- **Alcance de contenedor en el motor** (`crostini-container-procfs`,
  `android-container-procfs`) y regla nueva **`container-not-host`**, que
  acompaña siempre a esas capturas. Una captura de contenedor declara además
  `chromeos_host` como no observable y **nunca** da veredicto `normal`.
- **Pestaña Verificar** en el panel, en las cuatro modalidades: abre un informe
  exportado, recalcula su huella SHA-256 y distingue íntegro, editado, ilegible
  y ajeno. Verificar evidencia no requiere leer el equipo.
- **Catálogo de modalidades** publicado por el producto: la pestaña Acerca
  imprime qué mide cada una, en los dos idiomas.
- `scripts/build-modalities.mjs` y `scripts/build-apk.mjs`: empaquetado
  determinista sin Gradle y sin dependencias, con escritores propios de ZIP,
  TAR y AR.
- `scripts/check-packages.mjs`: 17 comprobaciones que **abren** cada artefacto
  construido y cuentan lo que lleva dentro, porque una build en verde puede
  entregar un paquete vacío.
- [`docs/MODALIDADES.md`](docs/MODALIDADES.md): qué corre en un Chromebook, qué
  mide cada formato y cómo se instala.
- 21 pruebas nuevas (52 en total) sobre contenedores, verificación de informes,
  lectura de `/proc` y reproducibilidad del empaquetado.

### Cambiado

- El panel ya no habla con `chrome.*`: el acceso al equipo llega por un
  adaptador `host.mjs` que cada modalidad aporta. El mismo `ui.mjs` viaja, byte
  a byte, en las cuatro.
- El guardián de «solo local» cubre ahora las cuatro modalidades, incluidos el
  manifiesto de Android y las fuentes Java, y exige que el WebView lleve la red
  bloqueada y use un origen `.invalid`, reservado para no resolver nunca.
- `schema_version` del contrato de evidencia: `0.1` → `0.2`.

### No incluido, y por qué

- **No se publica un `.aab`.** Un Android App Bundle no se instala en ningún
  equipo: es el formato de subida a Google Play, que genera los APK a partir de
  él. Este producto no se distribuye por Play, así que el `.aab` sería un
  fichero inservible. Lo instalable en Android es el APK, y ese sí se publica.

### Corregido tras publicar el tag

- La cabecera gzip llevaba el byte del sistema que comprimió (3 en Unix, 10 en
  Windows), único byte en que diferían el `.deb` y el `.tar.gz` construidos en
  Windows y los publicados por la CI. Fijado a 3: ahora una build en Windows
  desde `git archive v0.2.0` reproduce **byte a byte** los cuatro paquetes que
  publicó la CI, y así está comprobado.
- El workflow de la landing subía el artefacto y lo desplegaba en el mismo job,
  y `deploy-pages` leía «Found 0 artifact(s)» antes de que el registro
  estuviera disponible. Separado en dos jobs, que es el patrón documentado.

### Sin validar

Nada se ha ejecutado todavía en un Chromebook físico. Sigue abierto en
[`docs/VALIDACION.md`](docs/VALIDACION.md), que ahora detalla también qué quedó
sin comprobar de cada modalidad nueva.

## [0.1.0] — Entrega inicial

### Añadido

- Extensión Manifest V3 con panel interno de ocho secciones y captura explícita
  (`F5`), sin trabajo en segundo plano.
- Colectores de CPU (medida entre dos muestras), memoria y capacidad de
  almacenamiento, con descarte de los identificadores de disco.
- Motor de reglas local con cuatro familias: `cpu-pressure`, `memory-pressure`,
  `platform-unverified` y `surface-unavailable`, esta última auditando la propia
  cobertura del informe.
- Veredicto, puntaje acumulativo 0-100 y cobertura declarada por superficie.
- Export JSON canónico con huella **SHA-256** que detecta ediciones posteriores.
- Captura de demostración marcada como `demo`, para evaluar el panel sin un
  Chromebook.
- Interfaz en **español e inglés**, con ids de regla neutrales al idioma.
- Tema claro, oscuro y automático; navegación por teclado y enlace de salto.
- Historial local de 100 capturas y umbrales editables, en `chrome.storage.local`.
- Iconos PNG generados desde código y verificados en CI.
- Cuatro puertas de calidad (sintaxis, «solo local», iconos y 31 pruebas) con
  réplica local en Bash y PowerShell.
- CI en Node 20, 22 y 24; release por tag con ZIP y `SHA256SUMS.txt`; landing en
  GitHub Pages.
- 16 documentos: manual, instalación, arquitectura, heurísticas, amenazas,
  límites, privacidad, contrato de evidencia, pruebas, CI, problemas, validación,
  checklist de lanzamiento y roadmap.

### Pendiente

- Validación en un Chromebook físico. El artefacto publicado está verificado
  —se instala, captura y exporta— pero **no sobre hardware ChromeOS real**
  → [`docs/VALIDACION.md`](docs/VALIDACION.md).
- Publicación en la Chrome Web Store y empaquetado firmado.
