// Service worker mínimo: sólo abre el panel en su propia ventana. No captura
// nada por su cuenta, no programa temporizadores y no escucha la red.
//
// La lógica está en `panel_window.mjs` para poder probarla sin navegador; aquí
// sólo se conectan las APIs reales de Chrome. `chrome.windows` no exige ningún
// permiso: el permiso «tabs», que no pedimos, sólo gobierna el acceso a la
// URL, el título y el icono de las pestañas del usuario, y no hace falta para
// abrir una ventana con una página de la propia extensión.

import { panelController } from './panel_window.mjs';

// `storage.session` se vacía al reiniciar el navegador, que es exactamente lo
// que queremos: un id de ventana de la sesión anterior ya no existe. Si no
// estuviera disponible, `storage.local` sirve igual y `onStartup` lo limpia.
const store = chrome.storage.session ?? chrome.storage.local;

const panel = panelController({
  windows: chrome.windows,
  tabs: chrome.tabs,
  runtime: chrome.runtime,
  store,
});

chrome.action.onClicked.addListener(() => { panel.open(); });

// Si el usuario cierra la ventana, se olvida su id: el siguiente clic en el
// icono abre una ventana nueva en lugar de intentar enfocar una que ya no está.
chrome.windows?.onRemoved?.addListener((id) => { panel.closed(id); });

chrome.runtime.onStartup?.addListener(() => { panel.reset(); });
