# Arquitectura

## Principio

Todo el acceso a `chrome.*` vive en dos archivos (`core/snapshot.mjs` y
`core/collectors.mjs`). El motor de reglas no sabe que existe un navegador: es
JavaScript puro, sin E/S, y por eso se puede probar entero sin Chrome.

```mermaid
flowchart LR
    SW["background.js<br/>service worker"] -->|abre| P["index.html<br/>panel interno"]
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
│   ├── background.js        ← service worker: solo abre el panel
│   ├── index.html           ← cascarón del panel, sin recursos remotos
│   ├── style.css            ← tema claro y oscuro con variables CSS
│   ├── ui.mjs               ← render, estado y persistencia
│   ├── icons/               ← PNG generados desde código, verificados en CI
│   └── core/
│       ├── config.mjs       ← umbrales, pesos y superficies declaradas
│       ├── collectors.mjs   ← TODA la normalización de `chrome.system.*`
│       ├── rule_engine.mjs  ← las cuatro familias de regla, sin E/S
│       ├── snapshot.mjs     ← captura, JSON canónico y huella SHA-256
│       ├── demo.mjs         ← captura de ejemplo marcada como `demo`
│       └── strings/         ← ES y EN; los ids son neutrales al idioma
├── scripts/                 ← guardianes de calidad, generador de iconos y CI local
├── tests/                   ← 31 pruebas con `node:test`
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
