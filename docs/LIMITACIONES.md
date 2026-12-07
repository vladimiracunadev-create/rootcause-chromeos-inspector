# Limitaciones honestas

- **El alcance es una extensión, no un agente del sistema.** ChromeOS no expone
  a una extensión procesos, kernel, red ni arranque verificado. Lo que no se
  puede mirar se declara; nunca se rellena con un cero.
- **`chrome.system.storage` solo expone capacidad.** El espacio libre y la
  ocupación no son observables, así que la pestaña Almacenamiento lo dice en vez
  de estimarlo.
- **Fuera de ChromeOS no se captura nada.** Si la plataforma informada no es
  `cros`, la extensión se detiene y emite `platform-unverified`. Es preferible a
  mostrar datos de un sistema que esta edición no entiende.
- **El historial se borra de forma lógica.** Vaciarlo o desinstalar la extensión
  elimina las entradas de `chrome.storage.local`, pero **no es un borrado
  forense** del almacenamiento.
- **Una sola pestaña de diagnóstico por perfil.** Dos pestañas abiertas pueden
  escribir el historial a la vez; no hay bloqueo entre ellas.
- **La huella SHA-256 prueba integridad, no autoría.** No hay firma digital del
  autor: cualquiera puede generar un informe y su huella. Para cadena de
  custodia, conserva el original y su hash por un canal aparte.
- **El guardián de «solo local» es estático.** Comprueba el código del
  repositorio; no demuestra la ausencia absoluta de tráfico del navegador ni
  sustituye una auditoría independiente.
- **No hay validación en un Chromebook físico todavía.** El release publicado
  está verificado —se descarga, se descomprime, carga sus módulos, captura y
  exporta con huella correcta— pero esa verificación **no se hizo sobre hardware
  ChromeOS real**. El estado exacto está en [VALIDACION.md](VALIDACION.md).
- **No está en la Chrome Web Store.** Se carga sin empaquetar, lo que exige el
  modo de desarrollador de extensiones. Si la política del dominio lo impide, no
  hay que intentar eludirla.
