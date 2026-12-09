# RootCause ChromeOS Inspector

```text
╔═══════════════════════════════════════════════════════════════════════════════════╗
║                                                                                   ║
║  ██████╗  ██████╗  ██████╗ ████████╗ ██████╗  █████╗ ██╗   ██╗███████╗███████╗    ║
║  ██╔══██╗██╔═══██╗██╔═══██╗╚══██╔══╝██╔════╝ ██╔══██╗██║   ██║██╔════╝██╔════╝    ║
║  ██████╔╝██║   ██║██║   ██║   ██║   ██║      ███████║██║   ██║███████╗█████╗      ║
║  ██╔══██╗██║   ██║██║   ██║   ██║   ██║      ██╔══██║██║   ██║╚════██║██╔══╝      ║
║  ██║  ██║╚██████╔╝╚██████╔╝   ██║   ╚██████╗ ██║  ██║╚██████╔╝███████║███████╗    ║
║  ╚═╝  ╚═╝ ╚═════╝  ╚═════╝   ╚═╝    ╚═════╝ ╚═╝  ╚═╝ ╚═════╝╚══════╝╚══════╝      ║
║                                                                                   ║
║                     C H R O M E O S   I N S P E C T O R                           ║
║      Sensor forense local para Chromebook · 4 modalidades · JS · v0.3.0           ║
╚═══════════════════════════════════════════════════════════════════════════════════╝
```

[![CI](https://github.com/vladimiracunadev-create/rootcause-chromeos-inspector/actions/workflows/ci.yml/badge.svg)](https://github.com/vladimiracunadev-create/rootcause-chromeos-inspector/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)
[![Manifest](https://img.shields.io/badge/manifest-v3-orange.svg)](extension/manifest.json)
[![Node](https://img.shields.io/badge/node-%E2%89%A5%2020.11-green.svg)](docs/REQUIREMENTS.md)
[![Dependencias](https://img.shields.io/badge/dependencias-0-success.svg)](docs/TESTING.md)
[![Telemetría](https://img.shields.io/badge/telemetr%C3%ADa-cero-success.svg)](docs/POLITICA_DE_PRIVACIDAD_LOCAL.md)
[![Pruebas](https://img.shields.io/badge/pruebas-71-success.svg)](docs/TESTING.md)
[![Version](https://img.shields.io/badge/version-0.3.0-yellow.svg)](CHANGELOG.md)
[![Modalidades](https://img.shields.io/badge/modalidades-4-informational.svg)](docs/MODALIDADES.md)

🌐 **[Página del producto →](https://vladimiracunadev-create.github.io/rootcause-chromeos-inspector/)**
· 📘 **[Manual de usuario →](docs/MANUAL_USUARIO.md)**
· 🛡️ **[Qué detecta hoy, y qué no →](docs/DETECCION_AMENAZAS.md)**
· 📦 **[Qué modalidad corre en tu Chromebook →](docs/MODALIDADES.md)**

---

**RootCause ChromeOS Inspector es el hermano de Chromebook de
[rootcause-windows-inspector](https://github.com/vladimiracunadev-create/rootcause-windows-inspector),
[rootcause-macos-inspector](https://github.com/vladimiracunadev-create/rootcause-macos-inspector),
[rootcause-web-inspector](https://github.com/vladimiracunadev-create/rootcause-web-inspector),
[rootcause-linux-inspector](https://github.com/vladimiracunadev-create/rootcause-linux-inspector)
y [rootcause-server](https://github.com/vladimiracunadev-create/rootcause-server):**
una extensión Manifest V3 que mide la presión real de recursos de un ChromeOS y
que **declara en la misma pantalla todo lo que no pudo mirar**.

> **Diagnóstico primero. Intervención después.**

Hereda la razón de existir de la familia y la lleva a la plataforma más cerrada
de todas. En Windows RootCause lee procesos, autoarranque y servicios. **En
ChromeOS una extensión no tiene nada de eso**, y la respuesta honesta no es
inventar métricas: es medir lo que sí se puede medir y publicar el resto como
hueco declarado.

Es un **sensor de apoyo a la decisión**, no un antivirus: no borra nada, no
bloquea nada y no modifica el sistema. Captura cuando tú se lo pides, explica
cada hallazgo con evidencia y deja un informe exportable con huella SHA-256.

---

## 📦 Las cuatro modalidades, y qué mide cada una

El producto se entrega en cuatro formatos que **sí** corren en un Chromebook.
Sólo uno de ellos mide el Chromebook.

| Modalidad | Artefacto | Qué mide |
|---|---|---|
| **Extensión MV3** | `…-extension-v0.3.0.zip` | **El ChromeOS anfitrión**: CPU, RAM, capacidad, plataforma |
| App web instalable (PWA) | `…-pwa-v0.3.0.zip` | Nada del equipo. Verifica evidencia y abre la demostración |
| App Android (APK) | `…-android-v0.3.0.apk` | **El contenedor Android**, aislado del anfitrión |
| Paquete Linux (Crostini) | `…-crostini-v0.3.0.deb` | **El contenedor Linux**, aislado del anfitrión |

ChromeOS corre Android y Linux en contenedores aislados del sistema anfitrión.
Desde dentro no hay forma de leerlo. Por eso toda captura hecha en un
contenedor sale con el hallazgo **`container-not-host`** incorporado y con
`chromeos_host` declarado como no observable: el informe no se puede confundir
con un diagnóstico del Chromebook ni leyéndolo fuera de contexto.

**No se publica un `.aab`**: un Android App Bundle no se instala en ningún
equipo, es el formato de subida a Google Play, y este producto no se distribuye
por ahí.

Las cuatro verifican la huella SHA-256 de un informe exportado por cualquiera
de ellas: comprobar evidencia no requiere leer el equipo.

Detalle completo, con instalación paso a paso →
[`docs/MODALIDADES.md`](docs/MODALIDADES.md)

---

## ⚡ Inicio rápido

### En un Chromebook

```text
1 · Descargar el ZIP del release y verificar su SHA-256
2 · Descomprimirlo desde Archivos
3 · chrome://extensions → activar «Modo de desarrollador» de extensiones
4 · «Cargar descomprimida» → la carpeta descomprimida
5 · Pulsa el icono: el panel se abre en su propia ventana, no en una pestaña
    (la que contiene manifest.json)
5 · Abrir RootCause y pulsar Capturar (F5)
```

Guía completa → [`docs/INSTALACION_EXTENSION.md`](docs/INSTALACION_EXTENSION.md)

> Si la política de tu organización no permite cargar extensiones sin empaquetar,
> **no intentes eludirla**: pídeselo a quien administra el dominio.

### Sin un Chromebook

El panel trae una **captura de demostración** marcada como tal (`source: "demo"`
en el JSON y un aviso en pantalla), para evaluar la interfaz entera antes de
instalar nada. Abre el panel y pulsa **Ver captura de demostración**.

### Desarrollo

```sh
git clone https://github.com/vladimiracunadev-create/rootcause-chromeos-inspector.git
cd rootcause-chromeos-inspector
sh scripts/ci-local.sh      # cero dependencias: no hay npm install
```

---

## 🔍 Qué problema resuelve

| Pregunta | Cómo RootCause ayuda |
|---|---|
| ¿Este Chromebook está saturado o me lo parece? | Uso de CPU medido **entre dos muestras**, no un contador absoluto |
| ¿Estoy al límite de memoria? | Presión de RAM contra umbrales que **tú** editas |
| ¿Qué capacidad tiene cada disco conectado? | Capacidad declarada, **sin leer su identidad ni su contenido** |
| ¿El diagnóstico se completó de verdad? | La regla `surface-unavailable` audita al propio informe |
| ¿Qué partes del equipo nadie miró? | La pestaña Cobertura las lista siempre, con el motivo |
| ¿Puedo demostrar cómo estaba el equipo hoy? | Export JSON con huella **SHA-256** del contenido canónico |
| ¿Estoy ejecutando esto donde corresponde? | Fuera de ChromeOS no se captura nada y se dice por qué |

---

## 🧠 Motor de reglas local

```mermaid
flowchart LR
    C["🧩 Extensión MV3<br/>chrome.system.*"] --> S["📸 Captura explícita"]
    S --> E["🧠 Motor de reglas<br/>JavaScript puro"]
    E --> V{"Veredicto"}
    V -->|"🟢"| OK["Normal"]
    V -->|"🟡"| W["Advertencia"]
    V -->|"🔴"| CR["Crítico"]
    V -->|"⚪"| UN["Desconocido"]
    E --> H[("🗃 Historial local<br/>100 capturas")]
    E --> X["📤 Export JSON<br/>+ huella SHA-256"]
```

El mismo principio del motor de la edición Windows (Rust) y de la Web (JS),
reducido a lo que ChromeOS concede. **Cuatro familias de regla:**

| Superficie | Reglas |
|---|---|
| 🔥 CPU | `cpu-pressure` |
| 🧮 Memoria | `memory-pressure` |
| 🖥️ Plataforma | `platform-unverified` |
| 🔎 Cobertura | `surface-unavailable` |

### La regla que audita al propio diagnóstico

`surface-unavailable` es la más importante del conjunto y **no detecta ninguna
amenaza**: detecta a RootCause diagnosticando a medias. Si una superficie que
debería leerse falló, el informe queda **PARCIAL** y la pestaña Cobertura dice
cuál y por qué.

Un diagnóstico incompleto presentado como completo es peor que no diagnosticar.

Especificación de cada regla, umbral y puntaje →
[`docs/HEURISTICAS.md`](docs/HEURISTICAS.md)

---

## 🔒 «Solo local» es comprobable, no una promesa

**1 · El manifiesto no pide nada más.** Cuatro permisos —`system.cpu`,
`system.memory`, `system.storage`, `storage`—, **cero permisos de host**, cero
content scripts.

**2 · El navegador bloquea la red.** La CSP de las páginas de la extensión fija
`connect-src 'none'`. Aunque alguien colara una llamada saliente, Chrome la
impediría.

**3 · La CI tumba la build si eso cambiara.**
[`scripts/check-local-only.mjs`](scripts/check-local-only.mjs) corre en cada
push y cada PR y verifica seis cosas: permisos exactos, ninguna clave prohibida
en el manifiesto, CSP cerrada, ningún sumidero de red ni código dinámico, ningún
recurso remoto, ninguna API de datos de navegación, y cero dependencias.

**4 · Los identificadores de disco se descartan en el colector**, con una prueba
que falla si alguien los reintroduce. El `id` y el `name` de un dispositivo
identifican tu hardware y no hacen falta para medir presión de recursos.

```sh
node scripts/check-local-only.mjs   # córrelo tú mismo
```

Detalle completo → [`docs/POLITICA_DE_PRIVACIDAD_LOCAL.md`](docs/POLITICA_DE_PRIVACIDAD_LOCAL.md)

---

## 🗂️ Secciones del panel

| Pestaña | Descripción |
|---|---|
| **Resumen** | Semáforo, puntaje 0-100, CPU, RAM y hallazgos con evidencia y recomendación |
| **Recursos** | Cada métrica capturada, con nombre y unidad |
| **Almacenamiento** | Capacidad declarada por dispositivo; el espacio libre **no** es observable |
| **Cobertura** | Superficie por superficie: disponible, parcial o no disponible, con su motivo |
| **Historial** | Hasta 100 capturas locales, abribles y borrables |
| **Configuración** | Umbrales, tema claro/oscuro/automático e idioma **ES · EN** |
| **Manual** | Las cinco ideas que hay que entender antes de leer un veredicto |
| **Acerca** | Versión, licencia y garantías |

Atajos: `F5` captura · `Ctrl`+`E` exporta.

---

## 📐 Estructura del repositorio

```text
rootcause-chromeos-inspector/
├── extension/
│   ├── manifest.json        ← permisos exactos + CSP con `connect-src 'none'`
│   ├── background.js        ← service worker: solo abre el panel
│   ├── index.html           ← cascarón del panel, sin recursos remotos
│   ├── style.css            ← tema claro y oscuro con variables CSS
│   ├── ui.mjs               ← render, estado y persistencia (compartido)
│   ├── host.mjs             ← adaptador de anfitrión de ESTA modalidad
│   ├── icons/               ← PNG generados desde código, verificados en CI
│   └── core/
│       ├── config.mjs       ← umbrales, pesos y superficies declaradas
│       ├── collectors.mjs   ← TODA la normalización de `chrome.system.*`
│       ├── procfs.mjs       ← `/proc` → la misma forma, para los contenedores
│       ├── rule_engine.mjs  ← las cinco familias de regla, sin E/S
│       ├── snapshot.mjs     ← captura, JSON canónico y huella SHA-256
│       ├── demo.mjs         ← captura de ejemplo marcada como `demo`
│       └── strings/         ← ES y EN; los ids son neutrales al idioma
├── packages/
│   ├── pwa/                 ← host sin medición, service worker y manifiesto web
│   ├── android/             ← host de puente, manifiesto sin permisos y Java
│   └── crostini/            ← host de `/proc`, CLI en español y su LEEME
├── scripts/                 ← guardianes de calidad, empaquetadores y CI local
├── tests/                   ← 71 pruebas con `node:test`
├── docs/                    ← 17 documentos
├── landing/                 ← página de producto en GitHub Pages
└── .github/workflows/       ← ci.yml · release.yml · deploy-landing.yml
```

---

## 🚀 Validación automática

- **`ci.yml`** — sintaxis, guardián de «solo local», iconos regenerados y
  comparados con su generador, **71 pruebas** en una matriz de **Node 20, 22 y
  24**, y las **17 comprobaciones que abren los paquetes construidos** y cuentan
  lo que llevan dentro.
- **`release.yml`** — tag `v*` → puertas de calidad + coherencia de versión
  (tag = `VERSION` = `manifest.json` = `package.json`) + las cuatro modalidades
  (ZIP de la extensión, ZIP de la PWA, `.deb` y `.tar.gz` de Crostini y el APK
  firmado) + ZIP del código + `SHA256SUMS.txt` + release publicado con sus
  notas. Sin clave de firma en los secretos, el APK se omite y el resto sale
  igual: antes que un APK firmado con una clave desechable, ninguno.
- **`deploy-landing.yml`** — página de producto en GitHub Pages.
- Acciones **pinneadas a commit SHA** y permisos mínimos por workflow.

Réplica local: `sh scripts/ci-local.sh` · `./scripts/ci-local.ps1`

---

## 📁 Estado de entrega

### ✅ Incluye

- **Cuatro modalidades** que corren en un Chromebook: extensión MV3, PWA instalable, APK de Android y paquete `.deb` para Crostini
- Panel de 9 secciones en **español e inglés**, idéntico byte a byte en las cuatro
- Motor de reglas con cinco familias, **incluida la auditoría de su propia cobertura** y el sello `container-not-host` de toda captura hecha en un contenedor
- Export JSON canónico con **huella SHA-256** verificable
- Captura de demostración marcada como tal, para evaluar sin un Chromebook
- Tema claro, oscuro y automático; navegación por teclado y enlace de salto
- Historial local de 100 capturas y umbrales editables
- Iconos PNG **generados desde código**, sin dependencias
- **71 pruebas** y seis puertas de calidad reproducibles en local, una de ellas abriendo los artefactos ya construidos
- 17 documentos: modalidades, manual, arquitectura, heurísticas, privacidad, límites y operación
- CI en tres versiones de Node, release por tag y landing en Pages

### ❌ No incluye

- Publicación en la **Chrome Web Store** (se carga sin empaquetar)
- **Validación en un Chromebook físico** → [`docs/VALIDACION.md`](docs/VALIDACION.md)
- CRX firmado ni firma digital del autor del informe
- Detección de malware, procesos, red, kernel, Android o Crostini —
  **no hay superficie para ello** → [`docs/DETECCION_AMENAZAS.md`](docs/DETECCION_AMENAZAS.md)
- Espacio libre de disco: `chrome.system.storage` solo expone capacidad
- Telemetría, cuentas o backend, ni siquiera opcionales

---

## ⚠️ Limitaciones honestas

- **Una CPU y una RAM normales no certifican que el equipo esté seguro.** El
  veredicto describe las reglas evaluadas, nada más.
- **Esta es la edición más limitada de la familia**, por diseño de la
  plataforma: una extensión no ve el sistema operativo.
- **El guardián de «solo local» es estático.** Comprueba el código del
  repositorio; no sustituye una auditoría independiente.
- **El borrado del historial es lógico**, no forense.
- **La huella SHA-256 prueba integridad, no autoría.**
- **Una sola pestaña de diagnóstico por perfil**: no hay bloqueo entre pestañas.
- **Sin validación en un Chromebook físico todavía.** El artefacto publicado está verificado; el hardware real, no.

Lista completa → [`docs/LIMITACIONES.md`](docs/LIMITACIONES.md)

---

## 📚 Documentación

[Índice completo](docs/INDEX.md) ·
[Manual](docs/MANUAL_USUARIO.md) ·
[Instalación](docs/INSTALACION_EXTENSION.md) ·
[Arquitectura](docs/ARCHITECTURE.md) ·
[Heurísticas](docs/HEURISTICAS.md) ·
[Amenazas](docs/DETECCION_AMENAZAS.md) ·
[Privacidad](docs/POLITICA_DE_PRIVACIDAD_LOCAL.md) ·
[Contrato de evidencia](docs/CONTRATO_EVIDENCIA.md) ·
[Límites](docs/LIMITACIONES.md) ·
[Pruebas](docs/TESTING.md) ·
[CI](docs/CI_GITHUB.md) ·
[Problemas](docs/TROUBLESHOOTING.md) ·
[Validación](docs/VALIDACION.md) ·
[Roadmap](docs/ROADMAP.md) ·
[Seguridad](SECURITY.md)

Referencias externas: [APIs de Chrome Extensions](https://developer.chrome.com/docs/extensions/reference/api/)
· [lista de permisos](https://developer.chrome.com/docs/extensions/reference/permissions-list).

---

## 🤝 Contribuir

[`CONTRIBUTING.md`](CONTRIBUTING.md). La contribución más útil hoy: **validar la
extensión en un Chromebook real** y completar
[`docs/VALIDACION.md`](docs/VALIDACION.md) con modelo, versión de ChromeOS y
resultados.

## 📄 Licencia

[Apache-2.0](LICENSE).
