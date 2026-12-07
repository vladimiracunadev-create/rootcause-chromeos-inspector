# Contribuir

Gracias por mirar el código antes de instalarlo. Eso ya es la mitad de lo que
este proyecto defiende.

## La contribución más útil hoy

**Validar la extensión en un Chromebook real** y completar
[`docs/VALIDACION.md`](docs/VALIDACION.md) con el modelo, la versión de
ChromeOS, la arquitectura y los resultados de cada escenario del
[checklist de lanzamiento](docs/RELEASE_CHECKLIST.md).

## Flujo

1. Crear una rama desde `main`.
2. Añadir pruebas de regresión para lo que cambies.
3. Dejar las cuatro puertas en verde:

   ```sh
   sh scripts/ci-local.sh      # o ./scripts/ci-local.ps1
   ```

4. Documentar permisos, límites y cobertura si cambian.
5. Abrir la PR explicando **qué superficie nueva se observa y cuál sigue sin
   observarse**.

## Reglas que no se negocian

- **Ni un solo sumidero de red.** Nada de `fetch`, `XMLHttpRequest`,
  `WebSocket`, `sendBeacon`, `eval` ni código dinámico. La CI lo comprueba.
- **Cero dependencias**, de runtime y de desarrollo.
- **Ningún permiso nuevo** sin justificarlo en la PR y actualizar
  [`docs/POLITICA_DE_PRIVACIDAD_LOCAL.md`](docs/POLITICA_DE_PRIVACIDAD_LOCAL.md).
- **Nada de telemetría, cuentas, escaladas de privilegio ni recolección de
  secretos.**
- **Los ids de regla y el contrato de evidencia son estables.** Cambiarlos rompe
  la comparación entre equipos y entre ediciones de RootCause.
- **Ninguna superficie se rellena con un cero.** Lo que no se puede medir se
  declara como no disponible, con motivo.
- **Textos en los dos idiomas.** Una regla sin su entrada en `es` y en `en` hace
  fallar las pruebas.
- **Los iconos se generan**, no se editan: `node scripts/make-icons.mjs`.

## Lo que no se etiqueta como estable

Ninguna entrega se declara estable hasta probar instalación, actualización,
captura, exportación, borrado y desinstalación en equipos físicos.
