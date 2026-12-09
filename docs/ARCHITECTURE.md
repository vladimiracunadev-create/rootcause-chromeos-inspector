# Arquitectura

## Principio

El panel no nombra ninguna API concreta. Todo el acceso al equipo llega por un
**adaptador de anfitrión**, `host.mjs`, que cada modalidad aporta: la extensión
lo apoya en `chrome.*`, Crostini en `/proc`, Android en un puente nativo, y la
PWA declara que no puede medir. El motor de reglas no sabe que existe un
navegador: es JavaScript puro, sin E/S, y por eso se puede probar entero sin
Chrome.

Esa es la razón de que el mismo `ui.mjs` viaje byte a byte en las cuatro
modalidades. Lo que cambia entre ellas no es el panel: es qué puede leer de
verdad cada una, y eso queda escrito en el `scope` de cada captura.

| Modalidad | `host.mjs` | Fuente de las cifras | Alcance |
|---|---|---|---|
| Extensión MV3 | `extension/host.mjs` | `chrome.system.*` | `chromeos-browser-api` |
| PWA | `packages/pwa/host.mjs` | ninguna | — |
| Android | `packages/android/host-android.mjs` | puente nativo → `/proc` | `android-container-procfs` |
| Crostini | `packages/crostini/host-procfs.mjs` | `node:fs` → `/proc` | `crostini-container-procfs` |

`core/procfs.mjs` convierte el texto de `/proc` a la misma forma que devuelve
`chrome.system.cpu.getInfo()`, así que los colectores y las reglas valen sin
cambios para las cuatro.

```mermaid
flowchart LR
    SW["background.js<br/>service worker"] -->|chrome.windows.create| P["index.html<br/>ventana propia del panel"]
    P --> UI["ui.mjs<br/>render + estado"]
    UI --> SNAP["core/snapshot.mjs<br/>orquesta la captura"]
    SNAP --> COL["core/collectors.mjs<br/>chrome.system.*"]
    SNAP --> RE["core/rule_engine.mjs<br/>reglas puras"]
    RE --> V{"Veredicto"}
    UI --> STR["core/strings/<br/>ES · EN"]
    UI --> ST[("chrome.storage.local<br/>100 capturas + ajustes")]
    SNAP --> EXP["Export JSON<br/>+ huella SHA-256"]
```

## Árbol del repositorio

```text
rootcause-chromeos-inspector/
├── extension/
│   ├── manifest.json        ← permisos exactos + CSP con `connect-src 'none'`
│   ├── background.js        ← service worker (módulo ES): solo abre el panel
│   ├── panel_window.mjs     ← ventana propia del panel (probada sin navegador)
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
│   ├── build-modalities.mjs ← extensión, PWA y Crostini en `dist/`
│   ├── build-apk.mjs        ← aapt2 → javac → d8 → ZIP → zipalign → apksigner
│   ├── check-packages.mjs   ← ABRE cada artefacto y cuenta lo que lleva dentro
│   └── lib/archive.mjs      ← escritores propios de ZIP, TAR y AR
├── tests/                   ← 71 pruebas con `node:test`
├── landing/                 ← página de producto en GitHub Pages
└── .github/workflows/       ← ci.yml · release.yml · deploy-landing.yml
```

## Decisiones

| Decisión | Por qué |
|---|---|
| **Página interna, no popup** | Un popup se cierra al perder el foco y rompe la lectura de un informe largo |
| **Sin content scripts** | No hace falta tocar ninguna página del usuario para medir recursos |
| **`connect-src 'none'`** | Aunque alguien colara una llamada de red, el navegador la bloquearía |
| **Reglas separadas de colectores** | El motor se prueba entero sin navegador ni Chromebook |
| **Ids neutrales al idioma** | El JSON exportado se compara entre equipos y entre ediciones |
| **JSON canónico antes de la huella** | Sin orden de claves fijo, la misma captura daría huellas distintas |
| **La cobertura viaja con el resultado** | Un veredicto sin cobertura se lee como certificado, y no lo es |

## Lo que no hay

Sin backend, sin servidor local, sin base de datos, sin APIs privadas, sin
cambios en el arranque del equipo, sin inspección del anfitrión desde Crostini o
Android y sin reutilización de la interfaz nativa de las ediciones de escritorio
(aquella es Rust + egui; esta es HTML).
