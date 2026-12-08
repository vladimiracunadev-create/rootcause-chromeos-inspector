# Instalación en un Chromebook

Este documento cubre **la extensión MV3**, que es la única modalidad que mide
el Chromebook. Las otras tres —PWA, APK de Android y paquete de Crostini— se
instalan de otra forma y miden otra cosa: [MODALIDADES.md](MODALIDADES.md).

## Instalar

1. Descargar el ZIP de la extensión desde
   [Releases](https://github.com/vladimiracunadev-create/rootcause-chromeos-inspector/releases)
   y **verificar su suma SHA-256** contra `SHA256SUMS.txt`.
2. Descomprimirlo desde la aplicación **Archivos**.
3. Abrir `chrome://extensions`.
4. Activar **Modo de desarrollador** (el de extensiones, arriba a la derecha).
5. Pulsar **Cargar descomprimida** y elegir **la carpeta descomprimida**: la que
   contiene `manifest.json` en su raíz.

   El ZIP `…-extension-v*.zip` trae los archivos de la extensión directamente en
   su raíz. Si en cambio descargaste el ZIP del **código fuente**, la carpeta a
   elegir es `rootcause-chromeos-inspector/extension/`.
6. Abrir RootCause desde el menú de extensiones y pulsar **Capturar**.
7. Revisar la pestaña **Cobertura** antes de leer cualquier veredicto.

> Si la política de tu organización no permite cargar extensiones sin empaquetar,
> **no intentes eludirla**: pídeselo a quien administra el dominio.

## Verificar la descarga

```sh
sha256sum -c SHA256SUMS.txt
```

En ChromeOS sin Crostini, compara la suma a mano con la publicada en el release.

## Actualizar

Descargar la versión nueva, descomprimirla sobre la carpeta anterior y pulsar
**Actualizar** en `chrome://extensions`. El historial local se conserva: vive en
`chrome.storage.local`, no en la carpeta.

## Desinstalar

`chrome://extensions` → **Quitar**. Eso borra también el historial y los
ajustes guardados. Es un borrado lógico, no forense.

## Qué NO hace falta

- No hace falta el modo de desarrollador de **ChromeOS** (el que borra el equipo).
- No hace falta Crostini ni ninguna aplicación de Linux.
- No hace falta Node.js en el Chromebook.
- No hace falta una cuenta, ni conexión a internet para funcionar.
