# Puerta de lanzamiento

Nada de esto lo puede garantizar la CI. Se firma a mano antes de etiquetar.

## Antes del tag

- [ ] `sh scripts/ci-local.sh` en verde.
- [ ] `VERSION`, `package.json` y `extension/manifest.json` con la misma versión.
- [ ] `CHANGELOG.md` actualizado, sin reescribir entradas históricas.
- [ ] Documentación coherente con lo que el código hace hoy (conteos incluidos).

## En un Chromebook real

- [ ] Instalar como usuario normal; confirmar que **no** se piden permisos extra.
- [ ] Capturar y comprobar CPU, RAM, almacenamiento y cobertura.
- [ ] Forzar un fallo parcial y verificar que el informe queda **PARCIAL**.
- [ ] Interfaz en pantalla pequeña y navegación completa con teclado.
- [ ] Tema claro, oscuro y automático; idiomas ES y EN.
- [ ] Guardar umbrales, reabrir el panel y verificar que persisten.
- [ ] Exportar, verificar la huella SHA-256 y volver a importar el archivo a ojo.
- [ ] Borrar el historial y confirmar que queda vacío.
- [ ] Actualizar sobre una versión anterior sin perder el historial.
- [ ] Desinstalar y confirmar que no queda rastro en el perfil.
- [ ] Medir consumo de CPU y RAM en reposo y durante la captura.
- [ ] Comprobar en el panel de red del navegador que **no sale una sola petición**.
- [ ] Registrar modelo, versión de ChromeOS, arquitectura y resultados en
      [VALIDACION.md](VALIDACION.md).

## Después

- [ ] Etiquetar `v<VERSION>` solo tras revisión humana.
- [ ] Verificar el `SHA256SUMS.txt` publicado contra los ZIP descargados.
- [ ] Declarar en las notas del release qué quedó **sin validar en hardware
      real**, mientras [VALIDACION.md](VALIDACION.md) siga incompleto.

> La CI en verde no implica ensayo físico, ni firma del fabricante, ni auditoría
> independiente.
