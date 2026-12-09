# Manual de usuario

## Qué es esto, en una frase

Una extensión que mide **cuánta presión tiene tu Chromebook** y que te dice, en
la misma pantalla, **todo lo que no pudo mirar**.

No es un antivirus. No borra nada. No bloquea nada. No manda nada a ninguna
parte.

## Las nueve pestañas

| Pestaña | Qué verás |
|---|---|
| **Resumen** | Semáforo, puntaje 0-100, CPU, RAM y los hallazgos con su evidencia |
| **Recursos** | Cada métrica capturada, con su nombre y su unidad |
| **Almacenamiento** | Capacidad declarada por dispositivo. El espacio libre **no** es observable |
| **Cobertura** | Superficie por superficie: disponible, parcial o no disponible, con el motivo |
| **Verificar** | Abre un informe exportado y recalcula su huella SHA-256: dice si fue editado después de exportarse. Funciona con informes de cualquier modalidad |
| **Historial** | Hasta 100 capturas locales, con su veredicto; se pueden abrir y borrar |
| **Configuración** | Umbrales de advertencia y crítico, tema claro/oscuro/automático e idioma ES/EN |
| **Manual** | Las cinco ideas que hay que entender antes de leer un veredicto |
| **Acerca** | Versión, licencia, garantías y qué mide cada una de las cuatro modalidades |

## Cómo se lee el semáforo

| Veredicto | Qué significa | Qué NO significa |
|---|---|---|
| 🟢 **NORMAL** | Ninguna regla evaluada se disparó | Que el equipo esté limpio o seguro |
| 🟡 **ADVERTENCIA** | Algún recurso superó el umbral de advertencia, o una superficie no se pudo leer | Que haya una amenaza |
| 🔴 **CRÍTICO** | Algún recurso superó el umbral crítico | Que haya malware |
| ⚪ **DESCONOCIDO** | No se pudo evaluar ninguna métrica | Que no pase nada |

Junto al veredicto siempre aparece **COBERTURA PARCIAL**. Es deliberado: esta
edición nunca puede ver el equipo entero, y un informe incompleto presentado
como completo sería peor que no diagnosticar.

## Atajos

| Tecla | Acción |
|---|---|
| `F5` | Capturar |
| `Ctrl` + `E` | Exportar el informe JSON |
| `↑` `↓` `←` `→` | Moverse entre secciones, con el foco en la barra lateral |
| `Inicio` / `Fin` | Primera y última sección |
| `Tab` | Recorrer los controles; el foco siempre se ve |

## La ventana

En la extensión, el icono abre el panel en **su propia ventana**, no en una
pestaña: se redimensiona, se maximiza y se cierra como cualquier aplicación.
Volver a pulsar el icono enfoca la ventana que ya está abierta, respetando el
tamaño que le hayas dado, en lugar de abrir una segunda.

Si tu Chrome no permite una ventana propia, el panel se abre en una pestaña.
Es la misma página y el mismo motor.

## La captura de demostración

Si abres el panel sin capturar nada, el botón **Ver captura de demostración**
carga un informe de ejemplo marcado como `demo` en pantalla y en el JSON. Sirve
para evaluar el panel entero en cualquier equipo, sin un Chromebook y sin
instalar nada.

## Qué pasa con tus datos

Las capturas se guardan en `chrome.storage.local`, dentro de tu perfil de
Chrome. Se borran desde **Historial → Borrar historial** o desinstalando la
extensión. Ese borrado es lógico: **no es un borrado forense** del disco.

Antes de compartir un informe exportado, ábrelo y léelo. Contiene arquitectura,
número de CPU lógicas y capacidad de tus discos — nunca sus identificadores,
pero sí metadatos de tu equipo.
