# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/)
y versionado según [SemVer](https://semver.org/lang/es/).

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
