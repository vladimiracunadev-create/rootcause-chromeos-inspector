# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/)
y versionado según [SemVer](https://semver.org/lang/es/).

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
