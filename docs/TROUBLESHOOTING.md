# Problemas frecuentes

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| El veredicto es **DESCONOCIDO** y aparece `platform-unverified` | No estás en ChromeOS: la plataforma no informó `cros` | Usar la edición Windows, macOS o Web según el equipo |
| Chrome rechaza la carpeta al cargarla | La carpeta elegida no contiene `manifest.json` en su raíz | Con el ZIP de la extensión, elegir la carpeta descomprimida; con el ZIP del código, elegir `rootcause-chromeos-inspector/extension/` |
| No aparece **Cargar descomprimida** | El modo de desarrollador de extensiones está desactivado o bloqueado por política | Activarlo en `chrome://extensions`; si está bloqueado, hablar con quien administra el dominio |
| La pestaña Almacenamiento no muestra espacio libre | No es un fallo: `chrome.system.storage` solo expone capacidad | Ver [LIMITACIONES.md](LIMITACIONES.md) |
| Una superficie aparece como **no disponible** tras capturar | La API local no respondió o devolvió datos inválidos | Repetir la captura; si persiste, no leer el veredicto como completo |
| El historial se ve incompleto o desordenado | Dos pestañas del panel escribiendo a la vez | Usar una sola pestaña de diagnóstico por perfil |
| El botón Exportar está deshabilitado | No hay captura abierta todavía | Capturar, o abrir una del Historial o la de demostración |
| El informe exportado no coincide con su huella | El archivo se editó después de exportarlo | Recuperar el original; la huella hace exactamente este trabajo |
| `node --test` no encuentra pruebas | Se está ejecutando fuera de la raíz del repositorio | `cd` a la raíz y repetir |
