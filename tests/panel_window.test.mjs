// Ventana propia del panel. Se prueba con un doble de `chrome`: lo que importa
// es que no se abran ventanas duplicadas, que un id caduco no rompa nada y que
// un fallo de la API deje el panel accesible igual.

import test from 'node:test';
import assert from 'node:assert/strict';
import { PANEL_KEY, PANEL_PAGE, PANEL_SIZE, panelController } from '../extension/panel_window.mjs';

/** Doble del navegador. `fail` marca qué llamadas deben fallar. */
function fakeChrome({ fail = new Set(), live = new Set() } = {}) {
  const calls = [];
  let nextId = 7;
  const data = {};
  const guard = (name) => {
    calls.push(name);
    if (fail.has(name)) throw new Error(`${name}-unavailable`);
  };
  return {
    calls,
    data,
    windows: {
      create: async (options) => {
        guard('windows.create');
        calls.push(options);
        const id = nextId;
        nextId += 1;
        live.add(id);
        return { id };
      },
      get: async (id) => {
        guard('windows.get');
        if (!live.has(id)) throw new Error('no-such-window');
        return { id };
      },
      update: async (id, options) => {
        guard('windows.update');
        calls.push(options);
        return { id };
      },
    },
    tabs: {
      create: async (options) => {
        guard('tabs.create');
        calls.push(options);
        return { id: 1 };
      },
    },
    runtime: { getURL: (path) => `chrome-extension://abc/${path}` },
    store: {
      get: async (defaults) => {
        guard('store.get');
        return { ...defaults, ...data };
      },
      set: async (partial) => {
        guard('store.set');
        Object.assign(data, partial);
      },
    },
  };
}

test('the first click creates a resizable popup window and remembers it', async () => {
  const api = fakeChrome();
  const result = await panelController(api).open();

  assert.equal(result.action, 'created');
  const options = api.calls.find((call) => call && call.type === 'popup');
  assert.ok(options, 'the window must be created with type popup');
  assert.equal(options.url, `chrome-extension://abc/${PANEL_PAGE}`);
  assert.equal(options.focused, true);
  assert.equal(options.width, PANEL_SIZE.width);
  assert.equal(options.height, PANEL_SIZE.height);
  // `state` no puede combinarse con ancho y alto: pedirlo haría fallar la
  // llamada en lugar de abrir la ventana.
  assert.ok(!('state' in options), 'create must not send state together with a size');
  assert.equal(api.data[PANEL_KEY], result.id);
});

test('the window fits a 1366x768 Chromebook screen', () => {
  assert.ok(PANEL_SIZE.width <= 1366 - 40, `too wide: ${PANEL_SIZE.width}`);
  assert.ok(PANEL_SIZE.height <= 768 - 56, `too tall: ${PANEL_SIZE.height}`);
});

test('a second click focuses the open window instead of opening another', async () => {
  const api = fakeChrome();
  const panel = panelController(api);
  const first = await panel.open();
  const second = await panel.open();

  assert.equal(second.action, 'focused');
  assert.equal(api.calls.filter((call) => call === 'windows.create').length, 1);
  const update = api.calls.find((call) => call && call.focused === true && !call.type);
  assert.deepEqual(update, { focused: true });
  assert.equal(await panel.recall(), first.id);
});

test('focusing does not resize or un-maximize the window the user arranged', async () => {
  const api = fakeChrome();
  const panel = panelController(api);
  await panel.open();
  api.calls.length = 0;
  await panel.open();

  const update = api.calls.find((call) => call && typeof call === 'object');
  for (const forbidden of ['state', 'width', 'height', 'left', 'top']) {
    assert.ok(!(forbidden in update), `update must not send ${forbidden}`);
  }
});

test('a window id left over from a closed window is discarded, not focused', async () => {
  const live = new Set();
  const api = fakeChrome({ live });
  const panel = panelController(api);
  const first = await panel.open();

  // El usuario cierra la ventana mientras el service worker está detenido:
  // nadie avisó al controlador, así que el id sigue guardado pero ya no vale.
  live.delete(first.id);
  const again = await panel.open();

  assert.equal(again.action, 'created');
  assert.notEqual(again.id, first.id);
  assert.equal(api.calls.filter((call) => call === 'windows.create').length, 2);
  assert.equal(api.data[PANEL_KEY], again.id);
});

test('closing the panel window forgets its id', async () => {
  const api = fakeChrome();
  const panel = panelController(api);
  const { id } = await panel.open();

  await panel.closed(id + 1);
  assert.equal(await panel.recall(), id, 'another window closing must not clear the id');

  await panel.closed(id);
  assert.equal(await panel.recall(), null);
});

test('a browser restart clears the remembered id', async () => {
  const api = fakeChrome();
  const panel = panelController(api);
  await panel.open();
  await panel.reset();
  assert.equal(await panel.recall(), null);
});

test('when a window cannot be created the panel still opens, in a tab', async () => {
  const api = fakeChrome({ fail: new Set(['windows.create']) });
  const result = await panelController(api).open();

  assert.equal(result.action, 'tab');
  const tab = api.calls.find((call) => call && call.url?.endsWith(PANEL_PAGE) && !call.type);
  assert.ok(tab, 'the same internal page must be opened in a tab');
});

test('a browser without the windows API falls back to a tab', async () => {
  const api = fakeChrome();
  delete api.windows;
  const result = await panelController(api).open();

  assert.equal(result.action, 'tab');
  assert.ok(api.calls.includes('tabs.create'));
});

test('if nothing can be opened it is reported, not thrown', async () => {
  const api = fakeChrome({ fail: new Set(['windows.create', 'tabs.create']) });
  const result = await panelController(api).open();

  assert.equal(result.action, 'failed');
  assert.match(result.reason, /unavailable/);
});

test('a storage failure still opens the panel', async () => {
  const api = fakeChrome({ fail: new Set(['store.get', 'store.set']) });
  const result = await panelController(api).open();

  assert.equal(result.action, 'created');
  assert.ok(Number.isInteger(result.id));
});

test('a corrupt remembered id is ignored instead of being focused', async () => {
  for (const bad of ['7', -1, null, undefined, 1.5, {}]) {
    const api = fakeChrome();
    api.data[PANEL_KEY] = bad;
    const panel = panelController(api);
    assert.equal(await panel.recall(), null, `bad id accepted: ${JSON.stringify(bad)}`);
    assert.equal((await panel.open()).action, 'created');
  }
});

test('the service worker only wires the controller to real APIs', async () => {
  const { readFileSync } = await import('node:fs');
  const worker = readFileSync(new URL('../extension/background.js', import.meta.url), 'utf8');
  // Nada de capturar, medir ni temporizar desde el fondo: el service worker
  // abre el panel y se calla. Esto es parte del contrato de «pasivo».
  for (const forbidden of ['setInterval', 'setTimeout', 'chrome.alarms', 'chrome.system']) {
    assert.ok(!worker.includes(forbidden), `the service worker must not use ${forbidden}`);
  }
  assert.ok(worker.includes('panelController'), 'the worker must delegate to the controller');
});
