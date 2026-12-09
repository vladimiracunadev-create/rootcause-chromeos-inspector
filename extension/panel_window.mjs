// Ventana propia del panel, para que la extensión se use como una aplicación
// de escritorio y no como una pestaña más del navegador.
//
// La lógica vive aquí, separada del service worker, por dos razones:
//   1. se puede probar sin un navegador, inyectando un doble de `chrome`;
//   2. el worker de MV3 se detiene cuando está inactivo, así que el id de la
//      ventana abierta NO puede guardarse en una variable del módulo: se
//      guarda en el almacenamiento de la extensión y se vuelve a leer.
//
// Sigue siendo una ventana de extensión de Chrome, no una app nativa.

/**
 * Tamaño inicial de la ventana.
 *
 * Elegido para la pantalla de un Chromebook de 14 pulgadas (1366×768) con la
 * estantería visible: cabe entera sin que Chrome tenga que recortarla. El
 * usuario puede redimensionarla y maximizarla después; no se fija `state`
 * porque la documentación de `windows.create` prohíbe combinarlo con el ancho
 * y el alto.
 */
export const PANEL_SIZE = Object.freeze({ width: 1180, height: 680 });

/** Página interna del panel. La misma que abren todas las modalidades. */
export const PANEL_PAGE = 'index.html';

/** Clave del id de ventana recordado. */
export const PANEL_KEY = 'panel_window_id';

/**
 * Controlador de la ventana del panel.
 *
 * @param api  { windows, tabs, runtime, store }. `store` es un área de
 *   almacenamiento de la extensión con `get(defaults)` y `set(parcial)`.
 */
export function panelController(api) {
  async function recall() {
    try {
      const stored = await api.store.get({ [PANEL_KEY]: null });
      const id = stored?.[PANEL_KEY];
      return Number.isInteger(id) && id >= 0 ? id : null;
    } catch (error) {
      return null;
    }
  }

  async function remember(id) {
    try {
      await api.store.set({ [PANEL_KEY]: id });
    } catch (error) {
      // Perder el id sólo cuesta una ventana duplicada, no la captura.
    }
  }

  async function forget() {
    try {
      await api.store.set({ [PANEL_KEY]: null });
    } catch (error) {
      // Igual que arriba: no hay nada que salvar aquí.
    }
  }

  /**
   * Intenta enfocar la ventana ya abierta.
   *
   * `windows.get` es la única forma documentada de saber si un id sigue
   * siendo válido: si el usuario cerró la ventana mientras el worker estaba
   * detenido, la llamada falla y el id se descarta. Así no se abre una
   * segunda ventana del panel ni se intenta enfocar una que ya no existe.
   */
  async function focusExisting() {
    const id = await recall();
    if (id === null) return false;
    try {
      await api.windows.get(id);
      // Sin `state`: enfocar no debe deshacer el tamaño que puso el usuario,
      // ni sacar la ventana de maximizada.
      await api.windows.update(id, { focused: true });
      return true;
    } catch (error) {
      await forget();
      return false;
    }
  }

  /** Abre el panel: enfoca el que ya está, o crea su ventana, o una pestaña. */
  async function open() {
    try {
      if (await focusExisting()) return { action: 'focused' };
    } catch (error) {
      await forget();
    }

    const url = api.runtime.getURL(PANEL_PAGE);
    try {
      const win = await api.windows.create({
        url, type: 'popup', focused: true, ...PANEL_SIZE,
      });
      if (!Number.isInteger(win?.id)) throw new Error('window-without-id');
      await remember(win.id);
      return { action: 'created', id: win.id };
    } catch (error) {
      // Una ventana propia no está disponible en todos los contextos (modo
      // kiosco, perfiles gestionados, versiones recortadas). Abrir la misma
      // página en una pestaña es peor experiencia pero idéntico diagnóstico:
      // el panel y el motor son los mismos. Quedarse sin abrir, no.
      try {
        await api.tabs.create({ url });
        return { action: 'tab', reason: message(error) };
      } catch (fallbackError) {
        return { action: 'failed', reason: message(fallbackError) };
      }
    }
  }

  /** Aviso de que una ventana se cerró: olvida el id si era la del panel. */
  async function closed(id) {
    if (await recall() === id) await forget();
  }

  /** Arranque del navegador: ningún id de la sesión anterior sigue vivo. */
  async function reset() {
    await forget();
  }

  return { open, closed, recall, reset };
}

const message = (error) => (error instanceof Error ? error.message : String(error));
