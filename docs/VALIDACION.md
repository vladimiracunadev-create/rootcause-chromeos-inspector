# Estado de validación

## Validado en el entorno de construcción

| Comprobación | Resultado |
|---|---|
| `node scripts/check-syntax.mjs` | Aprobado |
| `node scripts/check-local-only.mjs` | Aprobado |
| `node scripts/make-icons.mjs --check` | Aprobado |
| `node --test` | 31 pruebas aprobadas, con colectores simulados |
| Render del panel con la captura de demostración | Aprobado en un navegador de escritorio, servido desde `127.0.0.1` |

## Pendiente en un Chromebook físico

| Equipo o escenario | Resultado |
|---|---|
| Chromebook real, APIs de ChromeOS verdaderas | **Pendiente** |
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
