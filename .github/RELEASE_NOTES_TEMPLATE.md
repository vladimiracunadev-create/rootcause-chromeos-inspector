## Instalar en un Chromebook

1. Descargar `rootcause-chromeos-inspector-extension-<versión>.zip`.
2. **Verificar la suma** contra `SHA256SUMS.txt` antes de descomprimir.
3. Descomprimirlo desde la aplicación **Archivos**.
4. `chrome://extensions` → activar **Modo de desarrollador** (el de extensiones).
5. **Cargar descomprimida** → la carpeta descomprimida, la que contiene
   `manifest.json` en su raíz.
6. Abrir RootCause y pulsar **Capturar** (`F5`).

```sh
sha256sum -c SHA256SUMS.txt
```

Guía completa: [`docs/INSTALACION_EXTENSION.md`](../blob/main/docs/INSTALACION_EXTENSION.md)

## Qué hace

Mide la presión de CPU y memoria y la capacidad de los dispositivos de
almacenamiento de un ChromeOS, y **declara en pantalla cada superficie que no
pudo inspeccionar**. Panel en español e inglés, tema claro y oscuro, historial
local de 100 capturas, umbrales editables y export JSON con huella SHA-256.

Sin telemetría, sin permisos de host, sin backend y sin dependencias.

## Qué se verificó antes de publicar

- Las cuatro puertas de calidad en Node 20, 22 y 24.
- El ZIP publicado, descomprimido en limpio: carga sus módulos, ejecuta una
  captura completa, no filtra identificadores de disco, y su huella SHA-256 se
  autoverifica y detecta manipulación del informe.

## Qué NO se verificó

**Hardware ChromeOS real.** La verificación anterior se hizo con las APIs de
Chrome simuladas, no sobre un Chromebook. Mientras
[`docs/VALIDACION.md`](../blob/main/docs/VALIDACION.md) siga con pendientes,
este proyecto **no declara soporte certificado**.

Tampoco hay publicación en la Chrome Web Store, CRX firmado ni firma digital del
autor de los informes.

## Límites que conviene leer antes de instalar

Esto **no es un antivirus**. No detecta malware, procesos, red, kernel, Android
ni Crostini: una extensión no tiene acceso a esas superficies.
**Una CPU y una RAM normales no certifican que el equipo esté seguro.**

→ [`docs/DETECCION_AMENAZAS.md`](../blob/main/docs/DETECCION_AMENAZAS.md) ·
[`docs/LIMITACIONES.md`](../blob/main/docs/LIMITACIONES.md)

---
