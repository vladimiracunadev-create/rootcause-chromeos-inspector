# Política de privacidad local

## El resumen

**Nada sale de tu equipo.** No hay servidor, no hay cuenta, no hay telemetría,
no hay analítica y no hay una sola petición de red en todo el código.

## Qué se lee

| Dato | Para qué |
|---|---|
| `os` y `arch` del navegador | Verificar que esto es un ChromeOS antes de capturar |
| Contadores de CPU por procesador lógico | Calcular el uso durante un intervalo de 250 ms |
| Capacidad y memoria disponible | Calcular la presión de memoria |
| Tipo y capacidad de cada dispositivo de almacenamiento | Mostrar la capacidad declarada |

## Qué NO se lee, nunca

Páginas abiertas, su contenido o su URL · historial de navegación · cookies o
sesiones · marcadores · descargas · contraseñas o formularios · portapapeles ·
cámara, micrófono o ubicación · contactos o cuentas · `id` y `name` de los
dispositivos de almacenamiento (se descartan en el colector, con prueba).

## Cómo se verifica, en vez de prometerlo

**1 · El manifiesto no pide nada más.** Cuatro permisos: `system.cpu`,
`system.memory`, `system.storage` y `storage`. Sin `host_permissions`, sin
`content_scripts`, sin `optional_permissions`, sin `web_accessible_resources`.

**2 · El navegador bloquea la red.** La CSP de las páginas de la extensión fija
`connect-src 'none'`.

**3 · La CI tumba la build si eso cambiara.**
[`scripts/check-local-only.mjs`](../scripts/check-local-only.mjs) comprueba en
cada push y cada PR que:

- los permisos sean exactamente esos cuatro;
- no aparezca ninguna clave prohibida en el manifiesto;
- la CSP siga cerrada;
- no haya `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, `EventSource`,
  `importScripts`, `eval` ni `Function(` en ningún archivo de la extensión;
- no se referencie ningún recurso remoto;
- no se use `chrome.cookies`, `chrome.history`, `chrome.downloads`,
  `chrome.scripting`, `chrome.webRequest`, `chrome.debugger` ni
  `declarativeNetRequest`;
- no haya dependencias declaradas, ni de runtime ni de desarrollo.

```sh
node scripts/check-local-only.mjs   # córrelo tú mismo
```

**4 · Cero dependencias.** Lo que no se instala no se puede comprometer.

## Dónde viven tus datos

En `chrome.storage.local`, dentro de tu perfil de Chrome: hasta 100 capturas y
tus ajustes. Se borran desde **Historial → Borrar historial** o desinstalando la
extensión. Es un borrado lógico, no forense.

## Antes de compartir un informe

Un informe exportado contiene arquitectura, número de CPU lógicas y capacidad de
tus discos. No contiene identificadores de hardware, pero sigue siendo
información de tu equipo: **ábrelo y léelo antes de enviarlo a nadie.**
