# Qué detecta hoy, y qué no

Un producto de seguridad que no publica sus límites no es honesto. Esta edición
es la **más limitada de la familia RootCause**, porque ChromeOS no le da a una
extensión acceso al sistema operativo.

## Lo que sí observa

| Pregunta | Cómo responde |
|---|---|
| ¿Este Chromebook está saturado de CPU? | Uso real medido entre dos muestras, no un contador absoluto |
| ¿Está al límite de memoria? | Memoria usada contra umbrales que el usuario edita |
| ¿Qué capacidad tiene cada dispositivo de almacenamiento? | Capacidad declarada, sin leer identidad ni contenido |
| ¿El diagnóstico se completó? | `surface-unavailable` y la pestaña Cobertura |
| ¿Puedo demostrar cómo estaba el equipo hoy? | Export JSON con huella SHA-256 verificable |
| ¿Estoy ejecutando esto donde corresponde? | `platform-unverified` si la plataforma no es `cros` |

## Lo que NO detecta

| No detecta | Por qué |
|---|---|
| Malware, rootkits, mineros ni procesos maliciosos | No hay API pública para enumerar procesos del anfitrión |
| Persistencia, autoarranque o servicios | No existe esa superficie para una extensión |
| Conexiones de red, exfiltración o dominios | No se inspecciona tráfico; es una renuncia deliberada |
| Integridad del sistema, kernel o verified boot | Sin acceso al kernel ni a registros protegidos |
| Extensiones instaladas, cookies o sesiones | Eso lo hace [Web Inspector](https://github.com/vladimiracunadev-create/rootcause-web-inspector) |
| Estado de Android (ARC) o de Crostini **desde la extensión** | Contenedores aislados del navegador. Hay modalidades que entran en ellos, pero miden el contenedor, nunca el anfitrión → [MODALIDADES.md](MODALIDADES.md) |
| Salud de la batería | Sin API disponible |
| Espacio libre y ocupación del disco | `chrome.system.storage` solo expone capacidad |

## La frase que hay que recordar

> **Una CPU y una RAM normales no certifican que el equipo esté seguro.**

El veredicto describe **las reglas evaluadas**, no el estado del equipo. Por eso
la cobertura viaja siempre junto al veredicto, en pantalla y en el JSON.

## Dónde está cada superficie

| Si quieres mirar… | Usa |
|---|---|
| El navegador: cookies, sesiones, extensiones, descargas | [rootcause-web-inspector](https://github.com/vladimiracunadev-create/rootcause-web-inspector) |
| Un escritorio Windows | [rootcause-windows-inspector](https://github.com/vladimiracunadev-create/rootcause-windows-inspector) |
| Un Mac | [rootcause-macos-inspector](https://github.com/vladimiracunadev-create/rootcause-macos-inspector) |
| Un servidor y la red que lo rodea | [rootcause-server](https://github.com/vladimiracunadev-create/rootcause-server) |

Dentro de Crostini, cualquier herramienta de Linux ve el **contenedor**, no el
ChromeOS anfitrión. Lo mismo vale para Android (ARC).

Desde la versión 0.2.0 el producto entra en esos dos contenedores con sus
propias modalidades —un `.deb` para Crostini y un APK para Android— pero **no
cambia nada de lo anterior**: siguen midiendo el contenedor. Lo que cambia es
que ahora lo dicen por escrito en cada informe, con el hallazgo
`container-not-host` y con `chromeos_host` declarado como no observable. Un
informe de contenedor nunca da veredicto `normal`.

Si lo que quieres es juzgar el Chromebook, la única modalidad que sirve es la
extensión MV3.
