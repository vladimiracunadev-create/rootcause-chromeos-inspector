# Estado de validación

## Validado en el entorno de construcción

| Comprobación | Resultado |
|---|---|
| `node scripts/check-syntax.mjs` | Aprobado |
| `node scripts/check-local-only.mjs` | Aprobado |
| `node scripts/make-icons.mjs --check` | Aprobado |
| `node --test` | 52 pruebas aprobadas, con colectores simulados |
| `node scripts/check-packages.mjs` | 17 comprobaciones aprobadas, abriendo los artefactos construidos |
| Firma del APK (`apksigner verify`) | Aprobado con los esquemas v2 y v3 |
| Panel de la modalidad Android con un puente de `/proc` simulado | Aprobado: devolvió las cifras exactas del simulacro y marcó `container-not-host` |
| Panel de la modalidad PWA en un navegador | Aprobado: captura deshabilitada y verificación correcta en los cuatro casos (íntegro, editado, ilegible, ajeno) |
| CLI de Crostini: captura y verificación | Aprobado: detectó un informe manipulado y salió con código 2 |
| Render del panel con la captura de demostración | Aprobado en un navegador de escritorio, servido desde `127.0.0.1` |

## Pendiente en un Chromebook físico

| Equipo o escenario | Resultado |
|---|---|
| Chromebook real, APIs de ChromeOS verdaderas | **Pendiente** |
| Instalación del APK por ADB en ChromeOS | **Pendiente** |
| Instalación del `.deb` con `dpkg` dentro de Crostini | **Pendiente** |
| Instalación de la PWA desde Chrome, y su uso sin conexión | **Pendiente** |
| Registro del service worker de la PWA en ejecución | **Pendiente**: el navegador usado en la build los tiene deshabilitados; sólo se comprobó, abriendo el paquete, que su lista de precarga coincide con los ficheros entregados |
| Lectura de `/proc` dentro de ARCVM y de Crostini reales | **Pendiente**: se probó con muestras de texto de `/proc` de un Linux |
| Pantalla pequeña y navegación con teclado | **Pendiente** |
| Instalación, actualización y desinstalación | **Pendiente** |
| Exportación, huella SHA-256 y borrado de historial en dispositivo | **Pendiente** |
| Consumo en reposo y durante la captura | **Pendiente** |
| Ausencia de tráfico saliente observada en el panel de red | **Pendiente** |

## Qué significa esto

Mientras esta tabla tenga un **Pendiente**, la documentación **no declara
soporte certificado** y cada release lo dice en sus notas. Las pruebas
automáticas verifican la lógica y la verificación del artefacto comprueba que lo
publicado se instala, captura y exporta; ninguna de las dos verifica el
dispositivo.

Si validas la extensión en un Chromebook, una PR que complete esta tabla —con
modelo, versión de ChromeOS y arquitectura— es la contribución más útil que
puede recibir este repositorio hoy.
