# Estado de validación

## Validado en el entorno de construcción

| Comprobación | Resultado |
|---|---|
| `node scripts/check-syntax.mjs` | Aprobado |
| `node scripts/check-local-only.mjs` | Aprobado |
| `node scripts/make-icons.mjs --check` | Aprobado |
| `node --test` | 71 pruebas aprobadas, con colectores simulados |
| `node scripts/check-packages.mjs` | 17 comprobaciones aprobadas, abriendo los artefactos construidos |
| Reproducibilidad de los cuatro paquetes sin firmar | Aprobado: construidos desde `git archive` del árbol publicado salen byte a byte idénticos a los de la copia de trabajo |
| Continuidad de la clave de firma del APK | Aprobado: el certificado sigue siendo `03be5280…a5ae7b`, el de las versiones anteriores |
| Firma del APK (`apksigner verify`) | Aprobado con los esquemas v2 y v3 |
| Panel de la modalidad Android con un puente de `/proc` simulado | Aprobado: devolvió las cifras exactas del simulacro y marcó `container-not-host` |
| Panel de la modalidad PWA en un navegador | Aprobado: captura deshabilitada y verificación correcta en los cuatro casos (íntegro, editado, ilegible, ajeno) |
| CLI de Crostini: captura y verificación | Aprobado: detectó un informe manipulado y salió con código 2 |
| Render del panel con la captura de demostración | Aprobado en un navegador de escritorio, servido desde `127.0.0.1` |
| Las nueve secciones, con y sin captura cargada | Aprobado: todas renderizan sin un solo error de JavaScript en consola |
| Panel a 1180×680 (el tamaño de la ventana nueva), 760×520 y 600×620 | Aprobado: la barra lateral se aprieta y después pasa arriba; las tarjetas no se cortan |
| Tema oscuro | Aprobado en un navegador, con `prefers-color-scheme: dark` |
| Navegación con flechas en la barra lateral | Aprobado en un navegador: `↓↓` + `Intro` cambió de sección, con el foco visible |
| Métrica ausente marcada `NO OBSERVABLE` | Aprobado: con una captura sin CPU, Resumen y Recursos lo declaran y muestran el motivo |
| Verificación de huella en el navegador | Aprobado en los cuatro casos: íntegro, editado, producto ajeno y sin huella |
| CLI de Crostini fuera de Linux | Aprobado: se niega a capturar y sale con código 1, en vez de etiquetar el disco del anfitrión como contenedor |
| Lógica de la ventana propia | Aprobado: 13 pruebas con un doble del navegador cubren creación, reutilización, id caduco, cierre, reinicio y fallo de cada API |

## Rendimiento medido

Medido con el panel servido desde `127.0.0.1` en un navegador de escritorio,
con las herramientas del propio navegador (`performance`).

| Qué | Medido |
|---|---|
| Apertura del panel hasta `load` | 204 ms, 12 recursos, 63,9 kB |
| Memoria JavaScript en reposo | 1,46 MiB de montículo usado |
| Pintar una sección | entre 0,03 y 0,50 ms; la más cara es Resumen |
| Captura completa | 259,9 ms |
| De eso, trabajo propio del motor | 0,1 ms |
| Huella SHA-256 del informe | 0,5 ms |
| Temporizadores que quedan corriendo | ninguno |

La captura tarda 260 ms porque **250 ms son la espera obligatoria entre las
dos muestras de CPU**: sin dos muestras no hay porcentaje de uso que medir. El
trabajo del motor es 0,1 ms. No hay `setInterval` ni `requestAnimationFrame`
en ninguna parte; el único `setTimeout` del panel libera la URL temporal del
fichero exportado, una vez. En reposo el producto no consume CPU porque no
hace nada: la captura es siempre explícita.

Durante esa misma medición, un `fetch` lanzado a mano desde la consola del
panel falló con `TypeError: Failed to fetch`: la CSP `connect-src 'none'`
bloqueó la petición en vivo, no sólo sobre el papel.

**Este equipo no es el Chromebook.** Las cifras se tomaron en un PC de
escritorio; en un Celeron con 8 GB serán peores, y cuánto peores está
**pendiente** de medir en el equipo real.

## Pendiente en un Chromebook físico

| Equipo o escenario | Resultado |
|---|---|
| Chromebook real, APIs de ChromeOS verdaderas | **Pendiente** |
| Instalación del APK por ADB en ChromeOS | **Pendiente** |
| Instalación del `.deb` con `dpkg` dentro de Crostini | **Pendiente** |
| Instalación de la PWA desde Chrome, y su uso sin conexión | **Pendiente** |
| Registro del service worker de la PWA en ejecución | **Pendiente**: el navegador usado en la build los tiene deshabilitados; sólo se comprobó, abriendo el paquete, que su lista de precarga coincide con los ficheros entregados |
| Lectura de `/proc` dentro de ARCVM y de Crostini reales | **Pendiente**: se probó con muestras de texto de `/proc` de un Linux |
| Pantalla pequeña y navegación con teclado | **Pendiente** en el equipo; comprobado en un navegador de escritorio con la ventana a tamaños de Chromebook, que no es lo mismo |
| **La ventana propia en un Chrome real** | **Pendiente**: `chrome.windows.create` no se ejecutó en ningún navegador. Sólo se probó la lógica contra un doble, porque el navegador de la build no carga extensiones descomprimidas. Abrir, enfocar, redimensionar, maximizar y reabrir en ChromeOS están sin verificar |
| Tamaño de ventana del APK (`<layout>`) en ChromeOS | **Pendiente**: sólo se verificó que el manifiesto lo declara |
| Instalación de la PWA con los iconos nuevos de 192 y 512 px | **Pendiente**: se verificó que viajan en el paquete y que el manifiesto los declara, no que Chrome ofrezca instalarla |
| Instalación, actualización y desinstalación | **Pendiente** |
| Exportación, huella SHA-256 y borrado de historial en dispositivo | **Pendiente** |
| Consumo en reposo y durante la captura | **Pendiente** en el equipo; medido en un PC de escritorio (ver «Rendimiento medido»), que no predice un Celeron |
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
