// Panel de diagnóstico, compartido por todas las modalidades.
// El acceso al equipo llega por `host.mjs`; aquí no se nombra ninguna API
// concreta. Sin frameworks, sin bundler y sin un solo recurso remoto.

import {
  DEFAULT_THRESHOLDS, HISTORY_LIMIT, METRIC_SURFACE, MODALITIES, PRODUCT_VERSION, thresholds,
} from './core/config.mjs';
import { addHistory, capture, toExport, verifyExport } from './core/snapshot.mjs';
import host from './host.mjs';
import { demoSnapshot } from './core/demo.mjs';
import { describeFinding, DEFAULT_LOCALE, LOCALES, strings } from './core/strings/index.mjs';

const PAGES = ['summary', 'resources', 'storage', 'coverage', 'verify', 'history', 'settings', 'manual', 'about'];
const THEMES = ['auto', 'light', 'dark'];

const state = {
  snapshot: null,
  history: [],
  settings: { ...DEFAULT_THRESHOLDS, theme: 'auto', locale: DEFAULT_LOCALE },
  page: 'summary',
  busy: false,
  verification: null,
};

let t = strings(DEFAULT_LOCALE);

const byId = (id) => document.getElementById(id);

function el(tag, text, parent, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  if (parent) parent.append(node);
  return node;
}

function button(text, parent, onClick) {
  const node = el('button', text, parent);
  node.addEventListener('click', onClick);
  return node;
}

function panel(parent, title, detail) {
  const box = el('div', undefined, parent, 'panel');
  el('strong', title, box);
  if (detail) el('p', detail, box, 'muted');
  return box;
}

function setStatus(text) {
  byId('status').textContent = text;
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = THEMES.includes(theme) ? theme : 'auto';
}

// Las cifras se escriben con el separador decimal del idioma activo: en
// español «5,72 GiB», en inglés «5.72 GiB». `Intl` ya viene en el navegador.
const number = (value, digits) => new Intl.NumberFormat(t.code, {
  minimumFractionDigits: digits, maximumFractionDigits: digits,
}).format(value);

const gib = (bytes) => `${number(bytes / 1024 ** 3, 2)} GiB`;
const pct = (value) => `${number(value, 1)} %`;

function formatMetric(key, value) {
  if (key === 'cpu_percent' || key === 'memory_used_percent') return pct(value);
  if (key.endsWith('_bytes')) return gib(value);
  if (key === 'logical_cpu') return number(value, 0);
  return String(value);
}

/**
 * Texto de un código de error del motor.
 * Las claves que terminan en guion cubren una familia (`meminfo-missing-…`).
 */
function errorText(code) {
  if (t.errors[code]) return t.errors[code];
  const family = Object.keys(t.errors)
    .find((key) => key.endsWith('-') && code.startsWith(key));
  return family ? t.errors[family] : code;
}

/**
 * Informa un fallo en lenguaje llano SIN perder el código: el texto es para
 * entender qué pasó y el código es lo que sirve para reportarlo.
 */
function fail(error) {
  const code = error instanceof Error ? error.message : String(error);
  setStatus(`${t.ui.error}: ${errorText(code)} [${code}]`);
}

/** Severidad de un porcentaje según los umbrales activos. */
function severityOf(value) {
  if (value >= state.settings.critical) return 'critical';
  if (value >= state.settings.warning) return 'warning';
  return 'normal';
}

/**
 * Tarjeta de una métrica porcentual, con la cifra, la barra y el detalle.
 * Si la métrica no se pudo observar lo dice con esas palabras, en lugar de
 * mostrar un cero o un guion que se podría leer como una medición.
 */
function meterTile(parent, label, value, detail) {
  const cell = el('div', undefined, parent, 'panel metric');
  el('span', label, cell);
  if (!Number.isFinite(value)) {
    el('strong', t.ui.not_observable, cell, 'unknown');
    if (detail) el('span', detail, cell, 'muted small');
    return cell;
  }
  const level = severityOf(value);
  el('strong', pct(value), cell, level);
  const bar = el('progress', undefined, cell, `meter ${level}`);
  bar.max = 100;
  bar.value = Math.min(100, Math.max(0, value));
  // La cifra ya va en texto justo encima: la barra es el mismo dato dibujado.
  bar.setAttribute('aria-hidden', 'true');
  el('span', detail ?? `${t.ui.thresholds}: ${pct(state.settings.warning)} · ${pct(state.settings.critical)}`,
    cell, 'muted small');
  return cell;
}

function renderChrome() {
  document.documentElement.lang = t.code;
  byId('brand-sub').textContent = 'CHROMEOS INSPECTOR';
  byId('foot').textContent = `v${PRODUCT_VERSION} · ${t.ui.local_only}`;
  byId('skip').textContent = t.ui.skip;
  byId('nav').setAttribute('aria-label', t.ui.sections);
  byId('body').setAttribute('aria-label', t.ui.panel);
  const captureButton = byId('capture');
  captureButton.textContent = host.capabilities.capture ? `${t.ui.capture} (F5)` : t.ui.capture;
  captureButton.disabled = !host.capabilities.capture;
  captureButton.title = host.capabilities.capture ? '' : t.ui.capture_unavailable;
  byId('export').textContent = t.ui.export;

  const nav = byId('nav');
  // Quién tenía el foco antes de rehacer la lista, para devolvérselo: cambiar
  // el idioma no debería expulsar del teclado a quien navega con él.
  const focused = document.activeElement?.dataset?.page;
  nav.replaceChildren();
  for (const page of PAGES) {
    const node = button(t.pages[page], nav, () => { show(page); });
    node.dataset.page = page;
    node.setAttribute('aria-current', page === state.page ? 'page' : 'false');
    if (page === focused) node.focus();
  }
}

/** Cambia de sección. Puesto aparte porque lo usan el ratón y el teclado. */
function show(page) {
  if (!PAGES.includes(page)) return;
  state.page = page;
  render();
}

function renderSettings(body) {
  const form = el('div', undefined, body, 'panel');
  const inputs = {};
  for (const [key, label] of [['warning', t.ui.warning_threshold], ['critical', t.ui.critical_threshold]]) {
    const field = el('label', label, form);
    field.htmlFor = key;
    const input = el('input', undefined, form);
    Object.assign(input, { id: key, type: 'number', min: '1', max: '100', value: String(state.settings[key]) });
    inputs[key] = input;
  }

  const themeLabel = el('label', t.ui.theme, form);
  themeLabel.htmlFor = 'theme';
  const themeSelect = el('select', undefined, form);
  themeSelect.id = 'theme';
  for (const theme of THEMES) {
    const option = el('option', t.ui[`theme_${theme}`], themeSelect);
    option.value = theme;
    option.selected = state.settings.theme === theme;
  }

  const localeLabel = el('label', t.ui.language, form);
  localeLabel.htmlFor = 'locale';
  const localeSelect = el('select', undefined, form);
  localeSelect.id = 'locale';
  for (const [code, table] of Object.entries(LOCALES)) {
    const option = el('option', table.name, localeSelect);
    option.value = code;
    option.selected = state.settings.locale === code;
  }

  button(t.ui.save, form, async () => {
    let next;
    try {
      next = {
        ...thresholds(Number(inputs.warning.value), Number(inputs.critical.value)),
        theme: themeSelect.value,
        locale: localeSelect.value,
      };
    } catch (error) {
      fail(error);
      return;
    }
    // Se aplica primero y se persiste después: un fallo de almacenamiento no
    // debe dejar la pantalla mostrando unos ajustes que ya no son los activos.
    state.settings = next;
    t = strings(next.locale);
    applyTheme(next.theme);
    renderChrome();
    render();
    setStatus(t.ui.saved);
    try {
      await host.storage.set({ settings: next });
    } catch (error) {
      fail(error);
    }
  });
}

function renderHistory(body) {
  if (state.history.length === 0) {
    el('p', t.ui.history_empty, body);
    return;
  }
  const select = el('select', undefined, body);
  select.setAttribute('aria-label', t.ui.history_select);
  state.history.forEach((item, index) => {
    const option = el('option', `${item.captured_at} · ${t.verdict[item.verdict]}`, select);
    option.value = String(index);
  });
  button(t.ui.history_open, body, () => {
    state.snapshot = state.history[Number(select.value)];
    state.page = 'summary';
    render();
  });
  button(t.ui.history_clear, body, async () => {
    if (!confirm(t.ui.history_confirm)) return;
    try {
      await host.storage.set({ history: [] });
      state.history = [];
      render();
      setStatus(t.ui.history_cleared);
    } catch (error) {
      fail(error);
    }
  });
  el('p', `${state.history.length} / ${HISTORY_LIMIT}`, body, 'muted');
}

function renderSummary(body, snapshot) {
  const verdict = el('div', undefined, body, `verdict ${snapshot.verdict}`);
  el('span', `${t.verdict[snapshot.verdict]} · ${t.ui.coverage_label} ${t.assessment[snapshot.assessment]}`, verdict);
  el('span', ` · ${t.ui.score} ${snapshot.score}/100`, verdict, 'muted');
  el('p', `${snapshot.captured_at} · ${t.scope[snapshot.scope] ?? snapshot.scope}`, body, 'muted');

  const grid = el('div', undefined, body, 'metrics');
  const m = snapshot.metrics;

  const cpus = Number.isFinite(m.logical_cpu)
    ? `${number(m.logical_cpu, 0)} ${t.metrics.logical_cpu}`
    : undefined;
  meterTile(grid, t.metrics.cpu_percent, m.cpu_percent, cpus);

  const used = Number.isFinite(m.memory_total_bytes) && Number.isFinite(m.memory_available_bytes)
    ? `${number((m.memory_total_bytes - m.memory_available_bytes) / 1024 ** 3, 2)} / `
      + `${gib(m.memory_total_bytes)} ${t.ui.used}`
    : undefined;
  meterTile(grid, t.metrics.memory_used_percent, m.memory_used_percent, used);

  el('h2', t.ui.findings, body);
  if (snapshot.findings.length === 0) {
    el('p', t.ui.no_findings, body);
    return;
  }
  for (const finding of snapshot.findings) {
    const text = describeFinding(finding, t.code);
    const box = panel(body, `${t.severity[finding.severity]} · ${text.title}`, text.evidence);
    el('p', text.recommendation, box, 'muted');
    el('code', finding.id, box);
  }
}

/**
 * Verificación de evidencia. Está en todas las modalidades, incluidas las que
 * no miden nada: recalcular una huella no requiere leer el equipo.
 */
function renderVerify(body) {
  el('p', t.ui.verify_hint, body, 'muted');
  const picker = el('input', undefined, body);
  Object.assign(picker, { type: 'file', accept: '.json,application/json', id: 'verify-file' });
  picker.setAttribute('aria-label', t.ui.verify_pick);
  picker.addEventListener('change', async () => {
    const file = picker.files?.[0];
    if (!file) return;
    try {
      const report = JSON.parse(await file.text());
      state.verification = { ...await verifyExport(report), file: file.name };
    } catch (error) {
      state.verification = { status: 'invalid', reason: 'not-json', file: file.name };
    }
    render();
  });

  const result = state.verification;
  if (!result) return;
  const label = { intact: t.ui.verify_intact, altered: t.ui.verify_altered }[result.status]
    ?? t.ui.verify_invalid;
  const box = panel(body, label, `${result.file} · ${result.reason}`);
  if (result.status === 'invalid') return;
  el('p', `${t.ui.verify_of} ${result.captured_at} · v${result.version} · ${t.scope[result.scope] ?? result.scope}`, box, 'muted');
  el('code', `${t.ui.verify_declared}: ${result.declared}`, box);
  el('code', `${t.ui.verify_recomputed}: ${result.recomputed}`, box);
}

function render() {
  const body = byId('body');
  body.replaceChildren();
  for (const node of byId('nav').children) {
    node.setAttribute('aria-current', node.dataset.page === state.page ? 'page' : 'false');
  }
  byId('export').disabled = !state.snapshot || state.busy;
  el('h1', t.pages[state.page], body);

  if (state.page === 'settings') { renderSettings(body); return; }
  if (state.page === 'history') { renderHistory(body); return; }
  if (state.page === 'manual') {
    for (const [title, detail] of t.manual) panel(body, title, detail);
    return;
  }
  if (state.page === 'verify') { renderVerify(body); return; }
  if (state.page === 'about') {
    const [name, measures] = t.modalities[host.id] ?? [host.id, ''];
    panel(body, `RootCause ChromeOS Inspector ${PRODUCT_VERSION}`,
      'Apache-2.0 · JavaScript sin dependencias · sin telemetría.');
    panel(body, `${t.ui.modality}: ${name}`, `${t.ui.measures}: ${measures}`);
    el('h2', t.ui.modalities_title, body);
    for (const modality of MODALITIES) {
      const [other, what] = t.modalities[modality.id] ?? [modality.id, ''];
      const box = panel(body, other, `${t.ui.measures}: ${what}`);
      el('code', modality.artifact.replace('{v}', PRODUCT_VERSION), box);
    }
    return;
  }

  const { snapshot } = state;
  if (!snapshot) {
    const box = panel(body, t.ui.empty_title, t.ui.empty_body);
    button(t.ui.open_demo, box, () => {
      state.snapshot = demoSnapshot(state.settings);
      render();
    });
    return;
  }

  if (snapshot.source === 'demo') el('div', t.ui.demo_banner, body, 'demo');

  if (state.page === 'summary') renderSummary(body, snapshot);
  else if (state.page === 'coverage') {
    const LEVEL = { available: 'normal', partial: 'warning', unavailable: 'unknown' };
    for (const [surface, detail] of Object.entries(snapshot.coverage)) {
      const box = el('div', undefined, body, 'panel');
      const head = el('strong', `${surface} · `, box);
      el('span', t.status[detail.status], head, LEVEL[detail.status] ?? 'unknown');
      el('p', t.reason[detail.reason] ?? detail.reason, box, 'muted');
    }
  } else if (state.page === 'storage') {
    el('p', t.ui.storage_note, body, 'muted');
    const devices = snapshot.metrics.storage_devices ?? [];
    if (devices.length === 0) el('p', t.ui.storage_empty, body);
    devices.forEach((device, index) => {
      panel(body, `${t.ui.device} ${index + 1} · ${device.type}`, gib(device.capacity_bytes));
    });
  } else if (state.page === 'resources') {
    // Se recorre la lista de métricas esperadas, no sólo las que llegaron: una
    // métrica ausente tiene que aparecer como NO OBSERVABLE, con el motivo que
    // declaró la cobertura. Si desapareciera de la pantalla, el informe se
    // leería como completo sin serlo.
    const extra = Object.keys(snapshot.metrics)
      .filter((key) => key !== 'storage_devices' && !(key in METRIC_SURFACE));
    // En rejilla y no apiladas: siete tarjetas en columna no caben en la
    // ventana de un Chromebook sin desplazarse.
    const cards = el('div', undefined, body, 'metrics');
    for (const key of [...Object.keys(METRIC_SURFACE), ...extra]) {
      const value = snapshot.metrics[key];
      const cell = el('div', undefined, cards, 'panel metric');
      el('span', t.metrics[key] ?? key, cell);
      if (value === undefined) {
        const surface = snapshot.coverage[METRIC_SURFACE[key]];
        el('strong', t.ui.not_observable, cell, 'unknown');
        el('span', t.reason[surface?.reason] ?? surface?.reason ?? '', cell, 'muted small');
        continue;
      }
      el('strong', formatMetric(key, value), cell, 'value');
    }
  }
}

async function refresh() {
  if (!host.capabilities.capture) { setStatus(t.ui.capture_unavailable); return; }
  if (state.busy) return;
  state.busy = true;
  byId('capture').disabled = true;
  byId('export').disabled = true;
  // `aria-busy` lo anuncian los lectores de pantalla y el cursor cambia a
  // «ocupado»: la captura tarda lo que tardan dos muestras de CPU.
  byId('main').setAttribute('aria-busy', 'true');
  setStatus(t.ui.capturing);
  try {
    state.snapshot = await capture(host, state.settings);
    const stored = await host.storage.get({ history: [] });
    state.history = addHistory(stored.history, state.snapshot);
    await host.storage.set({ history: state.history });
    setStatus(t.ui.captured);
  } catch (error) {
    fail(error);
  } finally {
    state.busy = false;
    byId('capture').disabled = !host.capabilities.capture;
    byId('main').setAttribute('aria-busy', 'false');
    render();
  }
}

async function exportJson() {
  if (!state.snapshot) return;
  try {
    const report = await toExport(state.snapshot);
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = el('a', undefined, document.body);
    link.href = url;
    link.download = `rootcause-chromeos-${state.snapshot.captured_at.replaceAll(':', '-')}.json`;
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus(`${t.ui.fingerprint}: ${report.fingerprint.value.slice(0, 16)}…`);
  } catch (error) {
    fail(error);
  }
}

// Flechas, Inicio y Fin recorren las secciones sin tener que pasar por cada
// boton con el tabulador. El tabulador sigue funcionando igual.
byId('nav').addEventListener('keydown', (event) => {
  const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
  const items = [...byId('nav').children];
  const at = items.indexOf(document.activeElement);
  if (at < 0) return;
  let next = null;
  if (step !== undefined) next = (at + step + items.length) % items.length;
  else if (event.key === 'Home') next = 0;
  else if (event.key === 'End') next = items.length - 1;
  if (next === null) return;
  event.preventDefault();
  items[next].focus();
});

byId('capture').addEventListener('click', refresh);
byId('export').addEventListener('click', exportJson);
document.addEventListener('keydown', (event) => {
  if (event.key === 'F5') { event.preventDefault(); refresh(); }
  if (event.ctrlKey && event.key.toLowerCase() === 'e') { event.preventDefault(); exportJson(); }
});

try {
  const stored = await host.storage.get({ history: [], settings: state.settings });
  state.history = Array.isArray(stored.history) ? stored.history : [];
  const limits = thresholds(stored.settings.warning, stored.settings.critical);
  state.settings = {
    ...limits,
    theme: THEMES.includes(stored.settings.theme) ? stored.settings.theme : 'auto',
    locale: LOCALES[stored.settings.locale] ? stored.settings.locale : DEFAULT_LOCALE,
  };
} catch (error) {
  fail(error);
}

t = strings(state.settings.locale);
applyTheme(state.settings.theme);
setStatus(t.ui.idle);
renderChrome();
render();
