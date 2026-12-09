# Modalidades en un Chromebook

Este documento responde una sola pregunta: **qué formatos corren de verdad en
ChromeOS y qué mide cada uno.** Está escrito para un ASUS Chromebook de 14" con
ChromeOS, pero vale para cualquier Chromebook.

La respuesta corta: **sólo la extensión MV3 mide el Chromebook.** Todo lo demás
corre, y hace algo útil, pero no puede mirar el anfitrión.

## Tabla

| Modalidad | Artefacto | ¿Arranca en ChromeOS? | Qué mide | Alcance declarado |
|---|---|---|---|---|
| Extensión MV3 | `…-extension-v0.3.0.zip` | Sí, modo desarrollador | **El ChromeOS anfitrión**: CPU, RAM, capacidad y plataforma | `chromeos-browser-api` |
| App web instalable (PWA) | `…-pwa-v0.3.0.zip` | Sí, se instala desde Chrome | Nada del equipo. Verifica evidencia y abre la demostración | — |
| App Android | `…-android-v0.3.0.apk` | Sí, con Linux y ADB | **El contenedor Android**, aislado del anfitrión | `android-container-procfs` |
| Paquete Linux (Crostini) | `…-crostini-v0.3.0.deb` | Sí, con Linux activado | **El contenedor Linux**, aislado del anfitrión | `crostini-container-procfs` |
| Android App Bundle | **no se publica** | **No. No se instala en ningún equipo** | — | — |

## Por qué los contenedores no sirven para juzgar el Chromebook

ChromeOS corre Android y Linux en contenedores separados del sistema
anfitrión. Dentro de uno de ellos, `/proc` describe el contenedor: su CPU
virtual, su memoria asignada, su sistema de ficheros. No existe ninguna vía
pública para leer el anfitrión desde dentro.

El producto no lo esconde con una nota al pie: lo mete en el motor. Toda
captura hecha desde un contenedor sale con el hallazgo **`container-not-host`**
y con `chromeos_host` declarado como no observable, así que el JSON exportado
no se puede confundir con un diagnóstico del Chromebook aunque se lea años
después y fuera de contexto.

Eso significa que un informe de la modalidad Android o Crostini **nunca** da
veredicto `normal`: lleva al menos una advertencia, por construcción.

## Por qué no hay AAB

Un **Android App Bundle** (`.aab`) no es un formato instalable. Es el formato
de **subida a Google Play**: Play lo recibe y genera a partir de él los APK que
cada dispositivo descarga. Un `.aab` no se instala en un Chromebook, ni en un
teléfono, ni con ADB.

Este producto no se distribuye por Google Play, así que un `.aab` sería un
fichero que nadie podría usar. Si algún día se publica en Play, el `.aab` se
generará entonces, con la clave de firma de Play, y este documento lo dirá.

Lo instalable en Android es el **APK**, y ese sí se publica.

## Cómo instalar cada una

### 1 · Extensión MV3 — la que mide el Chromebook

1. Descarga `rootcause-chromeos-inspector-extension-v0.3.0.zip`.
2. Descomprímelo. Los ficheros quedan **en la raíz** de la carpeta: dentro hay
   un `manifest.json`, no otra carpeta.
3. Abre `chrome://extensions`.
4. Activa **Modo de desarrollador** (arriba a la derecha).
5. **Cargar descomprimida** y elige la carpeta que contiene `manifest.json`.
6. Pulsa el icono de la extensión. El panel se abre **en su propia ventana**,
   redimensionable y maximizable, no en una pestaña.

Volver a pulsar el icono **enfoca la ventana que ya está abierta** en lugar de
abrir otra, y respeta el tamaño y la posición que le hayas dado. Si tu Chrome
no permite abrir una ventana propia (modo kiosco, perfil gestionado), el panel
se abre en una pestaña: es la misma página y el mismo motor.

No está en Chrome Web Store, así que el modo desarrollador es obligatorio.
ChromeOS muestra un aviso al iniciar sesión mientras haya extensiones en ese
modo; es lo esperado.

### 2 · App web instalable (PWA) — sin modo desarrollador

Sirve los ficheros del `…-pwa-v0.3.0.zip` desde cualquier origen `https` (o
abre la landing del proyecto), y en Chrome usa **Instalar** en la barra de
direcciones. Queda como una app más en el lanzador de ChromeOS.

Funciona sin conexión: su service worker precarga la app entera y después sirve
**sólo** desde la caché. Si un recurso no estaba precargado responde 503 en
lugar de salir a la red.

Lo que hace: abrir un informe exportado y **recalcular su huella SHA-256** para
decir si fue editado después de exportarse. Lo que no hace: medir el equipo.
Una página web no tiene acceso a `chrome.system.*`; eso sólo existe para una
extensión.

### 3 · App Android (APK) — mide el contenedor Android

> **Antes de activar ADB, lee esto.** Según la ayuda de Google, una vez
> activada la depuración ADB **queda activa para todas las cuentas del equipo**
> y **para desactivarla hay que hacer un Powerwash** (restablecimiento de
> fábrica), que borra los datos locales. Un Chromebook gestionado por un
> trabajo o un centro de estudios **no puede activarla**. El equipo **no** debe
> estar en modo de desarrollador: desde Chrome 81 no hace falta para esto.

Requiere, en ChromeOS:

1. **Configuración → Acerca de ChromeOS → Desarrolladores → Entorno de
   desarrollo de Linux**, activado.
2. **Configuración → Avanzada → Desarrolladores**, panel izquierdo **Linux →
   Desarrollar aplicaciones Android → Habilitar depuración ADB**, y
   **Reiniciar**.
3. En la terminal de Linux:

   ```sh
   sudo apt install -y adb
   adb connect arc
   adb install rootcause-chromeos-inspector-android-v0.3.0.apk
   ```

   `adb connect arc` es la forma documentada de alcanzar el contenedor Android
   desde la terminal de Linux. La primera vez aparece en pantalla una ventana
   de autorización de depuración USB que hay que aceptar.

Para actualizar: `adb install -r <apk>`, que sólo funciona porque la firma no
cambia. Para desinstalar: `adb uninstall dev.rootcause.chromeos`.

Queda en el lanzador. El APK **no pide un solo permiso de Android**: sin
`INTERNET` no puede hablar con la red aunque el código lo intentara.

Está firmado con una clave propia del proyecto, no con una de Google Play. La
huella SHA-256 del certificado se publica en las notas de cada versión; si
cambia entre versiones, hay que desinstalar antes de actualizar.

### 4 · Paquete Linux para Crostini — mide el contenedor Linux

Con el entorno de Linux activado, en su terminal:

El paquete declara `Depends: nodejs (>= 18)`, así que conviene comprobar la
versión antes de instalar: si `node --version` da menos de 18, `dpkg` fallará
por dependencia y hay que instalar un Node más nuevo o usar el `.tar.gz`.

```sh
sudo apt install -y nodejs
node --version
sudo dpkg -i rootcause-chromeos-inspector-crostini-v0.3.0.deb
rootcause-chromeos capturar --salida informe.json
```

Sin `dpkg`, el `.tar.gz` lleva lo mismo y se desempaqueta sobre `/`.

Node se usa sólo como intérprete; el programa no instala ni descarga nada.

## Verificar evidencia: lo que sí hacen todas

Las cuatro modalidades recalculan la huella SHA-256 del JSON canónico de un
informe y la comparan con la declarada. Verificar evidencia no requiere leer el
equipo, así que no depende del alcance de la modalidad: un informe capturado
con la extensión puede comprobarse desde la PWA, desde el APK o desde la CLI.

En la CLI: `rootcause-chromeos verificar informe.json` → `0` íntegro, `2`
alterado, `1` ilegible o ajeno.

## Qué no cubre ninguna modalidad

Procesos del anfitrión, kernel, integridad del arranque verificado, tráfico de
red, salud de la batería y el contenido de los discos. Está declarado en la
pestaña **Cobertura** de cada captura y en
[LIMITACIONES.md](LIMITACIONES.md). Ninguna modalidad es un antivirus, y un
veredicto `normal` no certifica que el equipo esté sano.

## Reproducibilidad

Los artefactos se construyen de forma determinista: fechas fijas, entradas
ordenadas y una cabecera gzip que no delata el sistema que compiló. Quien
quiera comprobar que lo publicado sale del código publicado:

```sh
git archive v0.2.0 | tar -x -C /tmp/rc && cd /tmp/rc
node scripts/build-modalities.mjs
sha256sum -c SHA256SUMS.txt   # las sumas del release
```

Hay que partir de `git archive`, no de un clon: un checkout con conversión de
finales de línea (`core.autocrlf`) cambia el contenido de los ficheros y, por
tanto, el del paquete. `git archive` aplica `.gitattributes`, que fija `eol=lf`,
y entrega siempre finales de línea LF.

Ese detalle no es teórico. Una copia de trabajo creada **antes** de que el
repositorio tuviera `.gitattributes` conserva ficheros con CRLF aunque lo
guardado esté en LF: construir ahí da cuatro paquetes distintos de los de la
CI, sin que nada en el código haya cambiado. Si te pasa, basta con volver a
obtener los ficheros del repositorio.

Comprobado para la versión 0.2.0: el ZIP de la extensión, el de la PWA, el
`.deb` y el `.tar.gz` construidos en Windows desde `git archive v0.2.0` salen
**byte a byte idénticos** a los que publicó la CI en Linux.

Comprobado para la versión 0.3.0: los mismos cuatro paquetes, construidos en
Windows desde `git archive` del árbol publicado, salen **byte a byte
idénticos** a los de una build hecha sobre la copia de trabajo. Es la
comprobación de que la build es determinista a partir del código; el cotejo
contra los bytes de la CI en Linux queda **pendiente** hasta que se publique
el release.

El APK queda fuera de esa comprobación por dos motivos, y conviene decir los
dos. Va firmado, y además `aapt2` produce bytes distintos según la versión de
build-tools que lo construya: comprobado, la CI usó la 37.0.0 y la build local
la 36.1.0, y el APK salió distinto con el mismo certificado. Para reproducir un
APK concreto hay que fijar la misma versión:

```sh
ROOTCAUSE_ANDROID_BUILD_TOOLS=37.0.0 node scripts/build-apk.mjs
```

Lo que sí se verifica siempre, y es lo que importa para poder actualizar la app
instalada, es la huella del certificado:

```sh
apksigner verify --print-certs rootcause-chromeos-inspector-android-v0.3.0.apk
```

Desde la versión 0.2.0, y también en la 0.3.0, debe decir
`03be528066783fea8b66a1feb38d2195329eac5478e2b8f8cad0df6de6a5ae7b`. Es el
mismo certificado: una actualización del APK sólo se instala encima si la
firma no cambió.

Esa misma huella la comprueba la CI: el workflow **APK** construye y firma a
demanda y falla si el certificado no es el de siempre, porque un cambio de
clave obligaría a desinstalar la app antes de actualizarla.

## Estado de validación

Lo que se comprobó para la versión 0.3.0 (el detalle completo, en
[VALIDACION.md](VALIDACION.md)):

- Las cuatro modalidades se construyen y sus artefactos se abren y se cuentan
  con `scripts/check-packages.mjs` (17 comprobaciones sobre los ficheros ya
  empaquetados, no sobre las fuentes).
- El APK se firma y `apksigner verify` lo da por válido con los esquemas v2
  y v3.
- El panel de la modalidad Android se ejecutó con un puente simulado y devolvió
  las cifras exactas que ese puente dictaba, con el hallazgo
  `container-not-host` presente.
- La modalidad PWA se ejecutó en un navegador: el botón de captura queda
  deshabilitado y la verificación distingue informe íntegro, informe editado,
  fichero ilegible e informe ajeno.
- La CLI de Crostini se ejecutó y detectó correctamente un informe manipulado.

Lo que **no** se comprobó:

- **Nada se ha ejecutado en un Chromebook físico.** Ni la instalación, ni ADB,
  ni `dpkg`, ni la instalación de la PWA desde Chrome.
- El registro del service worker de la PWA no se pudo verificar en ejecución
  (el navegador usado los tiene deshabilitados). Sólo se comprobó, abriendo el
  paquete, que la lista que precarga coincide exactamente con los ficheros que
  viajan.
- La lectura de `/proc` dentro de ARCVM y dentro de Crostini reales no se ha
  observado: se probó con muestras de texto de `/proc` de un Linux.
