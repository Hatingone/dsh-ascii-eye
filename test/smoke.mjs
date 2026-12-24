import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const host = await import('../index.js');
const defaults = { DOT: 5, PETALS: 5, PUPIL: 0.32, SPIN: 0.14, GREY: 225 };
const ranges = {
  DOT: [3, 12, 1],
  PETALS: [3, 12, 1],
  PUPIL: [0, 1, 0.01],
  SPIN: [0, 0.8, 0.01],
  GREY: [20, 255, 1],
};

assert.equal(pkg.name, 'dsh-ascii-eye');
assert.equal(pkg.dsh.client.platform, 'web');
assert.deepEqual(
  Object.fromEntries(Object.entries(host.Config.dict).map(([key, schema]) => [key, schema.meta.default])),
  defaults,
);
for (const key of Object.keys(defaults)) {
  const meta = host.Config.dict[key].meta;
  assert.equal(meta.volatile, true, `${key} should update live`);
  assert.equal(meta.min, ranges[key][0]);
  assert.equal(meta.max, ranges[key][1]);
  assert.equal(meta.step, ranges[key][2]);
}

for (const locale of ['en', 'ru', 'zh']) {
  const data = JSON.parse(await readFile(new URL(`../locale/${locale}.json`, import.meta.url), 'utf8'));
  assert.ok(data.meta.title.length > 3, `${locale} title`);
  assert.ok(data.meta.description.length > 80, `${locale} description`);
  for (const key of Object.keys(defaults)) assert.ok(data.meta.description.includes(key), `${locale}: ${key}`);
}
const icon = await readFile(new URL('../icon.svg', import.meta.url), 'utf8');
assert.ok(icon.includes('<svg') && icon.includes('viewBox="0 0 36 36"'));
assert.ok(!/<(script|style|text|foreignObject)\b/i.test(icon));
assert.ok((await stat(new URL('../icon.svg', import.meta.url))).size < 256 * 1024);

const original = {
  window: globalThis.window,
  document: globalThis.document,
  MutationObserver: globalThis.MutationObserver,
  ResizeObserver: globalThis.ResizeObserver,
  requestAnimationFrame: globalThis.requestAnimationFrame,
  cancelAnimationFrame: globalThis.cancelAnimationFrame,
  performance: globalThis.performance,
};

function createHooks() {
  const slots = new Map();
  let cursor = 0;
  let pending = [];
  let refQueue = [];
  function createElement(type, props, ...children) {
    const flat = [];
    const add = child => {
      if (Array.isArray(child)) child.forEach(add);
      else if (child !== null && child !== undefined && child !== false && child !== true) flat.push(child);
    };
    children.forEach(add);
    return { type, props: props || {}, children: flat };
  }
  const React = {
    Fragment: 'Fragment',
    createElement,
    useRef(initial) {
      const i = cursor++;
      if (!slots.has(i)) slots.set(i, refQueue.length > 0 ? refQueue.shift() : { current: initial });
      return slots.get(i);
    },
    useState(initial) {
      const i = cursor++;
      if (!slots.has(i)) slots.set(i, { value: typeof initial === 'function' ? initial() : initial });
      return [slots.get(i).value, next => {
        const slot = slots.get(i);
        slot.value = typeof next === 'function' ? next(slot.value) : next;
      }];
    },
    useEffect(effect, deps) {
      const i = cursor++;
      const previous = slots.get(i);
      const changed = !previous || !deps || !previous.deps
        || deps.length !== previous.deps.length || deps.some((value, index) => !Object.is(value, previous.deps[index]));
      if (changed) {
        if (previous && typeof previous.cleanup === 'function') previous.cleanup();
        const slot = { deps, cleanup: undefined };
        slots.set(i, slot);
        pending.push({ slot, effect });
      }
    },
  };
  return {
    React,
    queueRefs(...refs) { refQueue.push(...refs); },
    reset() {
      slots.clear();
      pending = [];
      cursor = 0;
      refQueue = [];
    },
    render(component, props) {
      cursor = 0;
      pending = [];
      return component(props);
    },
    runEffects() {
      const returned = [];
      for (const { slot, effect } of pending) {
        const cleanup = effect();
        if (typeof cleanup === 'function') {
          slot.cleanup = cleanup;
          returned.push(cleanup);
        }
      }
      pending = [];
      return returned;
    },
    cleanupAll() {
      for (const slot of slots.values()) {
        if (slot && typeof slot.cleanup === 'function') {
          slot.cleanup();
          slot.cleanup = undefined;
        }
      }
    },
  };
}

function findAll(node, predicate, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (predicate(node)) out.push(node);
  if (Array.isArray(node.children)) for (const child of node.children) findAll(child, predicate, out);
  return out;
}

function createEvents() {
  const listeners = new Map();
  return {
    add(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    remove(type, fn) { listeners.get(type)?.delete(fn); },
    fire(type, event = {}) { for (const fn of [...(listeners.get(type) || [])]) fn(event); },
    count(type) { return (listeners.get(type) || new Set()).size; },
  };
}

function createSyncedRef(initial) {
  let value = initial;
  const listeners = new Set();
  return {
    get: () => value,
    getSnapshot: () => value,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    set(next) {
      value = next;
      for (const listener of [...listeners]) listener();
    },
    listenerCount: () => listeners.size,
  };
}

let now = 1000;
let seed = 0x12345678;
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
};
const nativeRandom = Math.random;
Math.random = random;
Object.defineProperty(globalThis, 'performance', { value: { now: () => now }, configurable: true });

let nextRaf = 1;
const rafs = new Map();
globalThis.requestAnimationFrame = callback => {
  const id = nextRaf++;
  rafs.set(id, callback);
  return id;
};
globalThis.cancelAnimationFrame = id => { rafs.delete(id); };

function createMockCanvas() {
  const store = { draws: [], gradients: [], images: [], fills: [] };
  let pathArc = null;
  const context = {
    store,
    globalAlpha: 1,
    fillStyle: '#000',
    font: '',
    textAlign: '',
    textBaseline: '',
    setTransform() {},
    clearRect() {},
    fillRect() {},
    beginPath() { pathArc = null; },
    arc(x, y, radius) { pathArc = { x, y, radius }; },
    fill() { if (pathArc) store.fills.push({ style: this.fillStyle, arc: { ...pathArc } }); },
    drawImage(image) { store.images.push(image); },
    fillText(text, x, y) {
      store.draws.push({ text, x, y, alpha: this.globalAlpha, fill: this.fillStyle, font: this.font });
    },
    createRadialGradient() {
      const gradient = { stops: [], addColorStop(offset, color) { this.stops.push([offset, color]); } };
      store.gradients.push(gradient);
      return gradient;
    },
  };
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => context,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 330, height: 118 }),
    store,
  };
  return canvas;
}

const mainCanvas = createMockCanvas();
const mainContext = mainCanvas.getContext();
const probe = { style: { color: '', fontFamily: '' } };
const createdCanvases = [];
const windowEvents = createEvents();
const documentEvents = createEvents();
const motionListeners = new Set();
let reducedMotion = false;
let hidden = false;
const motionQuery = {
  get matches() { return reducedMotion; },
  addEventListener(type, fn) { if (type === 'change') motionListeners.add(fn); },
  removeEventListener(type, fn) { if (type === 'change') motionListeners.delete(fn); },
};
const bodyAttributes = new Set(['data-ds-dark-theme']);
const body = {
  hasAttribute(name) { return bodyAttributes.has(name); },
  setAttribute(name) { bodyAttributes.add(name); },
  removeAttribute(name) { bodyAttributes.delete(name); },
};
const mainRect = { left: 300, top: 50, width: 700, height: 550 };
const mainArea = { getBoundingClientRect: () => ({ ...mainRect }) };
const mutationObservers = [];
const resizeObservers = [];
class FakeMutationObserver {
  constructor(callback) { this.callback = callback; this.disconnected = false; this.target = null; mutationObservers.push(this); }
  observe(target) { this.target = target; }
  disconnect() { this.disconnected = true; }
}
class FakeResizeObserver {
  constructor(callback) { this.callback = callback; this.disconnected = false; this.target = null; resizeObservers.push(this); }
  observe(target) { this.target = target; }
  disconnect() { this.disconnected = true; }
}
globalThis.MutationObserver = FakeMutationObserver;
globalThis.ResizeObserver = FakeResizeObserver;
function fireTheme() {
  for (const observer of mutationObservers) {
    if (!observer.disconnected && observer.target === body) observer.callback([]);
  }
}

const fakeDocument = {
  get hidden() { return hidden; },
  body,
  documentElement: { clientWidth: 1000, clientHeight: 600 },
  createElement(tag) {
    assert.equal(tag, 'canvas');
    const canvas = createMockCanvas();
    createdCanvases.push(canvas);
    return canvas;
  },
  querySelector(selector) {
    return selector === '[data-slot="main"]' ? { parentElement: mainArea } : null;
  },
  addEventListener: documentEvents.add,
  removeEventListener: documentEvents.remove,
};
const fakeWindow = {
  __ModuleLoader__: { load(entry) { globalThis.loadedEntry = entry; } },
  innerWidth: 1000,
  innerHeight: 600,
  devicePixelRatio: 1,
  matchMedia: () => motionQuery,
  getComputedStyle(element) {
    if (element && element.style) {
      return {
        get color() {
          if (element.style.color !== 'var(--dsw-alias-bg-base)') return '';
          return bodyAttributes.has('data-ds-dark-theme') ? 'rgb(21, 21, 23)' : 'rgb(255, 255, 255)';
        },
        get fontFamily() {
          return element.style.fontFamily ? '"Cascadia Code", Consolas, monospace' : '';
        },
      };
    }
    if (element === body) return { getPropertyValue: () => '' };
    return { getPropertyValue: () => '' };
  },
  addEventListener: windowEvents.add,
  removeEventListener: windowEvents.remove,
};
globalThis.window = fakeWindow;
globalThis.document = fakeDocument;

await import('../client.js');
const entry = globalThis.loadedEntry;
assert.equal(entry.id, pkg.name);
const hooks = createHooks();
const plugin = entry.factory(name => {
  assert.equal(name, 'react');
  return hooks.React;
});
assert.deepEqual(plugin.inject, ['slots', 'locale']);

const registrations = [];
const lifecycle = [];
const disposedSlots = [];
let localeRegistration;
const fakeContext = {
  effect(fn, label) {
    const dispose = fn();
    if (typeof dispose === 'function') lifecycle.push({ dispose, label });
    return dispose;
  },
  locale: {
    register(ns, dictionaries) {
      localeRegistration = { ns, dictionaries, disposed: false };
      return () => { localeRegistration.disposed = true; };
    },
  },
  slots: {
    inject(name, callback) {
      const dispose = callback();
      return () => {
        disposedSlots.push(name);
        if (typeof dispose === 'function') dispose();
      };
    },
    register(options, component) {
      const registration = { options, component };
      registrations.push(registration);
      return () => {};
    },
  },
};
const refs = Object.fromEntries(Object.keys(defaults).map(key => [key, createSyncedRef(defaults[key])]));
plugin.apply(fakeContext, refs);
assert.equal(registrations.length, 2);
const overlay = registrations.find(item => item.options.name === 'shell.overlay');
const settings = registrations.find(item => item.options.name === 'plugins.row.config');
assert.ok(overlay && settings);
assert.equal(overlay.options.id, 'ascii-eye');
assert.ok(overlay.options.order < -1000, 'portal mounts before the cursor trail and other overlays');
assert.equal(settings.options.key, 'dsh-ascii-eye#ascii-eye');
assert.equal(settings.options.locale, 'asciiEyeSettings');
assert.equal(localeRegistration.ns, 'asciiEyeSettings');
for (const language of ['ru', 'en', 'zh']) {
  const dict = localeRegistration.dictionaries[language];
  assert.ok(dict, `missing dictionary ${language}`);
  for (const key of [
    'title', 'intro', 'dot', 'dotHint', 'petals', 'petalsHint', 'pupil', 'pupilHint',
    'spin', 'spinHint', 'grey', 'greyHint', 'preview', 'save', 'discard', 'defaults', 'saved', 'failed',
  ]) assert.ok(dict[key], `missing translation ${language}.${key}`);
}

const portal = ({ children }) => children;
const overlayProps = {
  ...overlay.options.inject(),
  useDocumentPortal: () => portal,
};
hooks.queueRefs({ current: mainCanvas }, { current: probe });
const tree = hooks.render(overlay.component, overlayProps);
assert.ok(findAll(tree, node => node.props['data-ascii-eye-root'] !== undefined).length === 1);
const rootNode = findAll(tree, node => node.props['data-ascii-eye-root'] !== undefined)[0];
assert.equal(rootNode.props.style.position, 'fixed');
assert.equal(rootNode.props.style.zIndex, -1);
assert.equal(rootNode.props.style.pointerEvents, 'none');
const backgroundCss = findAll(tree, node => node.type === 'style')[0].children.join('');
assert.ok(backgroundCss.includes('body:has([data-ascii-eye-root]) #root div:has(> [data-slot="main"])'));
assert.ok(backgroundCss.includes('#root div:has(> div > [data-slot="main"])'), 'must make the column wrapper transparent');
assert.ok(backgroundCss.includes('[data-slot="main.conversation"] > div[data-phase]'));

const setupCleanups = hooks.runEffects();
assert.equal(setupCleanups.length, 1);
assert.equal(mainCanvas.width, 1000);
assert.equal(mainCanvas.height, 600);
assert.equal(createdCanvases.length, 1);
const staticCanvas = createdCanvases[0];
const staticContext = staticCanvas.getContext();
assert.equal(rafs.size, 1, 'spin should start a requestAnimationFrame loop');
for (const key of Object.keys(defaults)) assert.equal(refs[key].listenerCount(), 1, `${key} should be subscribed`);
assert.ok(windowEvents.count('resize') === 1);
assert.ok(documentEvents.count('visibilitychange') === 1);
assert.equal(motionListeners.size, 1);
assert.equal(resizeObservers.length, 1);
assert.equal(resizeObservers[0].target, mainArea);
assert.equal(mutationObservers.length, 1);
assert.equal(mutationObservers[0].target, body);

const cx = 650;
const cy = 325;
const halfWidth = 315;
const lidHeight = halfWidth * 0.46;
const irisRadius = lidHeight * 1.16;
const ASCII_GLYPHS = new Set([' ', '.', ':', '+', '*', '#', '%', '@']);
function assertIrisDraws(draws, petals, pupil, angle = -Math.PI / 2, dot = 5) {
  const petalsSeen = new Set();
  assert.ok(draws.length > 100, 'iris should contain many ASCII dots');
  for (const draw of draws) {
    assert.equal(draw.text.length, 1);
    assert.ok(draw.text.charCodeAt(0) <= 127, `non-ASCII glyph: ${draw.text}`);
    assert.ok(ASCII_GLYPHS.has(draw.text) && draw.text !== ' ', `unexpected glyph: ${draw.text}`);
    assert.ok(draw.alpha > 0 && draw.alpha <= 0.26 + 1e-9);
    assert.ok(draw.font.startsWith('600 '));
    const dx = draw.x - cx;
    const dy = draw.y - cy;
    const radiusNorm = Math.hypot(dx, dy) / irisRadius;
    assert.ok(radiusNorm > pupil - 1e-9, 'the pupil must stay dark');
    assert.ok(radiusNorm < 0.81, 'iris stays inside its expected radius');
    const phi = Math.atan2(dy, dx) - angle;
    const c = Math.abs(Math.cos((petals * phi) / 2));
    const boundary = 0.14 + 0.74 * Math.pow(c, 0.75) - 0.17 * Math.pow(c, 18);
    assert.ok(
      radiusNorm < boundary + 1e-9,
      `glyph must lie inside the petal outline: rn=${radiusNorm} boundary=${boundary} dx=${dx} dy=${dy} phi=${phi} angle=${angle}`,
    );
    if (radiusNorm > pupil + 0.045) {
      const period = (2 * Math.PI) / petals;
      petalsSeen.add(((Math.round(phi / period) % petals) + petals) % petals);
    }
    assert.ok(Math.abs(Math.round((draw.x - cx) / dot) * dot - (draw.x - cx)) < 1e-6);
    assert.ok(Math.abs(Math.round((draw.y - cy) / dot) * dot - (draw.y - cy)) < 1e-6);
  }
  assert.equal(petalsSeen.size, petals, 'all petals should be visible');
}

const defaultDraws = [...mainContext.store.draws];
assertIrisDraws(defaultDraws, 5, 0.32);
assert.ok(defaultDraws.some(draw => ['#', '%', '@'].includes(draw.text)), 'petal outlines use dense glyphs');
assert.ok(Math.min(...defaultDraws.map(draw => Math.hypot(draw.x - cx, draw.y - cy) / irisRadius)) > 0.32);
assert.ok(staticContext.store.draws.length > 50, 'eyelids and dust are rendered on the static layer');
assert.ok(staticContext.store.draws.every(draw => draw.text.charCodeAt(0) <= 127));
assert.ok(staticContext.store.draws.some(draw => draw.text === '#' || draw.text === '%'));
assert.ok(staticContext.store.gradients.length >= 1);
assert.ok(staticContext.store.gradients.at(-1).stops.some(stop => stop[1] === 'rgb(21, 21, 23)'));
const initialPupilFill = staticContext.store.fills.at(-1);
assert.ok(initialPupilFill, 'the pupil is painted as a solid disk');
assert.equal(initialPupilFill.arc.x, cx);
assert.equal(initialPupilFill.arc.y, cy);
assert.ok(Math.abs(initialPupilFill.arc.radius - 0.32 * irisRadius) < 1e-9);
assert.equal(initialPupilFill.style, 'rgb(14, 14, 15)');
assert.equal(mainContext.store.images.at(-1), staticCanvas);

function clearMainDraws() {
  mainContext.store.draws.length = 0;
  mainContext.store.images.length = 0;
  mainContext.store.gradients.length = 0;
}
function flushFrame(delta) {
  now += delta;
  const callbacks = [...rafs.values()];
  rafs.clear();
  for (const callback of callbacks) callback(now);
}

// The rAF loop advances the iris by SPIN * elapsed seconds.
clearMainDraws();
flushFrame(20);
assert.equal(rafs.size, 1);
const beforeSpinDraws = [...mainContext.store.draws];
clearMainDraws();
flushFrame(500);
assert.equal(rafs.size, 1);
assert.ok(mainContext.store.draws.length > 100);
// The rAF loop caps one late frame to 0.25 s so returning to a background
// tab cannot make the iris jump by a large angle.
assertIrisDraws(mainContext.store.draws, 5, 0.32, -Math.PI / 2 + 0.14 * 0.25);
assert.notDeepEqual(
  mainContext.store.draws.map(draw => `${draw.text}${draw.x.toFixed(2)}:${draw.y.toFixed(2)}`),
  defaultDraws.map(draw => `${draw.text}${draw.x.toFixed(2)}:${draw.y.toFixed(2)}`),
  'rotation should change the iris text grid',
);

// Live settings: PETALS
clearMainDraws();
refs.PETALS.set(7);
assert.equal(mainContext.store.draws.length > 0, true);
assertIrisDraws(mainContext.store.draws, 7, 0.32, -Math.PI / 2 + 0.035);

// PUPIL
clearMainDraws();
refs.PUPIL.set(0.5);
assertIrisDraws(mainContext.store.draws, 7, 0.5, -Math.PI / 2 + 0.035);
assert.ok(Math.min(...mainContext.store.draws.map(draw => Math.hypot(draw.x - cx, draw.y - cy) / irisRadius)) > 0.5);
assert.ok(Math.abs(staticContext.store.fills.at(-1).arc.radius - 0.5 * irisRadius) < 1e-9, 'pupil fill follows PUPIL');

// DOT: spacing and font size update live; the static layer is rebuilt too.
const staticDrawsBeforeDot = staticContext.store.draws.length;
clearMainDraws();
refs.DOT.set(9);
assertIrisDraws(mainContext.store.draws, 7, 0.5, -Math.PI / 2 + 0.035, 9);
assert.ok(mainContext.store.draws.every(draw => draw.font.includes('9.90px')));
assert.ok(staticContext.store.draws.length >= staticDrawsBeforeDot);

// SPIN=0 stops the loop; a positive value starts it again.
clearMainDraws();
refs.SPIN.set(0);
assert.equal(rafs.size, 0);
assert.ok(mainContext.store.draws.length > 100);
refs.SPIN.set(0.2);
assert.equal(rafs.size, 1);
clearMainDraws();
flushFrame(100);
assert.equal(rafs.size, 1);
assert.ok(mainContext.store.draws.length > 100);

// GREY scales the alpha of every dynamic glyph without changing theme colours.
clearMainDraws();
refs.GREY.set(100);
assert.ok(mainContext.store.draws.length > 100);
assert.ok(mainContext.store.draws.every(draw => draw.alpha <= (100 / 255) * 0.26 + 1e-9));
assert.ok(mainContext.store.draws.some(draw => draw.fill === 'rgb(100, 100, 100)'));

// Put everything back to defaults before checking motion/theme paths.
for (const [key, value] of Object.entries(defaults)) refs[key].set(value);
clearMainDraws();
refs.GREY.set(225);
assert.equal(refs.SPIN.get(), 0.14);
assert.equal(rafs.size, 1);
assert.ok(mainContext.store.draws.every(draw => draw.alpha <= 0.26 + 1e-9));
assert.ok(mainContext.store.draws.some(draw => draw.alpha > 0.22));

// Reduced motion freezes the iris at its initial angle and cancels its loop.
function fireMotion(value) {
  reducedMotion = value;
  for (const fn of [...motionListeners]) fn({ matches: value });
}
clearMainDraws();
fireMotion(true);
assert.equal(rafs.size, 0);
const reducedDraws = [...mainContext.store.draws];
assert.ok(reducedDraws.length > 100);
// Reduced motion resets the iris to its initial, upright angle.
assertIrisDraws(reducedDraws, 5, 0.32, -Math.PI / 2);
assert.ok(refs.GREY.listenerCount() === 1, 'settings still work while motion is reduced');
clearMainDraws();
refs.GREY.set(200);
assert.ok(mainContext.store.draws.length > 100);
assert.equal(rafs.size, 0, 'a setting change does not restart motion under reduced-motion');
refs.GREY.set(225);
fireMotion(false);
assert.equal(rafs.size, 1);

// Visibility: hidden documents stop the loop, becoming visible renders and resumes.
hidden = true;
documentEvents.fire('visibilitychange');
assert.equal(rafs.size, 0);
hidden = false;
documentEvents.fire('visibilitychange');
assert.equal(rafs.size, 1);

// Light and dark themes use mirrored grey dots and the matching base canvas colour.
bodyAttributes.delete('data-ds-dark-theme');
clearMainDraws();
fireTheme();
assert.ok(mainContext.store.draws.length > 100);
assert.ok(mainContext.store.draws.every(draw => draw.fill === 'rgb(30, 30, 30)'), 'light theme mirrors GREY=225 to 30');
assert.ok(staticContext.store.gradients.at(-1).stops.some(stop => stop[1] === 'rgb(255, 255, 255)'));
assert.equal(staticContext.store.fills.at(-1).style, 'rgb(23, 23, 23)', 'the pupil stays dark on light themes');
bodyAttributes.add('data-ds-dark-theme');
clearMainDraws();
fireTheme();
assert.ok(mainContext.store.draws.every(draw => draw.fill === 'rgb(225, 225, 225)'));
assert.ok(staticContext.store.gradients.at(-1).stops.some(stop => stop[1] === 'rgb(21, 21, 23)'));
assert.equal(staticContext.store.fills.at(-1).style, 'rgb(14, 14, 15)');
assert.equal(rafs.size, 1, 'theme changes keep the running animation intact');

// Resizing updates both canvases and recentres the eye on the main column.
mainRect.width = 800;
mainRect.height = 500;
fakeWindow.innerWidth = 1400;
fakeWindow.innerHeight = 800;
windowEvents.fire('resize');
assert.equal(mainCanvas.width, 1400);
assert.equal(mainCanvas.height, 800);
assert.equal(staticCanvas.width, 1400);
assert.equal(staticCanvas.height, 800);
assert.equal(rafs.size, 1);
assert.ok(mainContext.store.draws.length > 100);

// The effect cleans up every owned resource.
hooks.cleanupAll();
assert.equal(rafs.size, 0);
for (const key of Object.keys(defaults)) assert.equal(refs[key].listenerCount(), 0);
assert.equal(windowEvents.count('resize'), 0);
assert.equal(documentEvents.count('visibilitychange'), 0);
assert.equal(motionListeners.size, 0);
assert.equal(resizeObservers[0].disconnected, true);
assert.equal(mutationObservers[0].disconnected, true);
assert.equal(mainCanvas.width, 0);

// Settings page: render with real hooks shim, edit, save, reset and failure.
const settingsHooks = createHooks();
const settingsPlugin = entry.factory(name => {
  assert.equal(name, 'react');
  return settingsHooks.React;
});
let settingsComponent;
settingsPlugin.apply({
  effect(fn) { return fn(); },
  locale: { register() { return () => {}; } },
  slots: {
    inject(_name, callback) { return callback(); },
    register(options, component) {
      if (options.name === 'plugins.row.config') settingsComponent = component;
      return () => {};
    },
  },
}, refs);
const settingsCopy = localeRegistration.dictionaries.ru;
let savedState = { ...defaults };
let revision = 4;
let writable = true;
let acceptWrites = true;
const writes = [];
const form = {
  get state() { return { value: savedState, revision, writable }; },
  async mutate(operations, expectedRevision) {
    writes.push({ operations, expectedRevision });
    return acceptWrites;
  },
};
const settingsProps = { form, t: key => settingsCopy[key] || key, view: 'page' };
let settingsTree = settingsHooks.render(settingsComponent, settingsProps);
settingsHooks.runEffects();
function getRanges() {
  return findAll(settingsTree, node => node.type === 'input' && node.props.type === 'range');
}
function buttonByText(text) {
  return findAll(settingsTree, node => node.type === 'button' && node.children.includes(text))[0];
}
function statusText() {
  return findAll(settingsTree, node => node.props.className === 'ascii-eye-status')[0].children.join('');
}
function reRenderSettings() {
  settingsTree = settingsHooks.render(settingsComponent, settingsProps);
  settingsHooks.runEffects();
}

let rangeInputs = getRanges();
assert.equal(rangeInputs.length, 5);
for (const input of rangeInputs) {
  const key = input.props['data-setting'];
  assert.equal(input.props.id, `ascii-eye-${key.toLowerCase()}`);
  assert.equal(input.props.min, ranges[key][0]);
  assert.equal(input.props.max, ranges[key][1]);
  assert.equal(input.props.step, ranges[key][2]);
  assert.equal(input.props.value, defaults[key]);
  assert.equal(input.props.disabled, false);
}
assert.ok(findAll(settingsTree, node => node.type === 'label' && node.props.htmlFor === 'ascii-eye-dot').length === 1);
assert.ok(findAll(settingsTree, node => node.props.className === 'ascii-eye-preview').length === 1, 'settings page has a live preview');
const rangeEndRows = findAll(settingsTree, node => node.props.className === 'ascii-eye-range-ends');
assert.equal(rangeEndRows.length, 5);
assert.deepEqual(rangeEndRows[0].children.flatMap(node => node.children), ['3 px', '12 px']);
assert.deepEqual(rangeEndRows.find((_, index) => getRanges()[index].props['data-setting'] === 'PUPIL').children.flatMap(node => node.children), ['0.00', '1.00']);
assert.equal(statusText(), settingsCopy.idle);
assert.equal(buttonByText(settingsCopy.save).props.disabled, true);
assert.equal(buttonByText(settingsCopy.discard).props.disabled, true);
assert.equal(buttonByText(settingsCopy.defaults).props.disabled, false);

// Editing the PETALS range makes the page dirty and exposes the exact values.
getRanges().find(input => input.props['data-setting'] === 'PETALS').props.onChange({ target: { value: '7' } });
reRenderSettings();
assert.equal(getRanges().find(input => input.props['data-setting'] === 'PETALS').props.value, 7);
assert.equal(statusText(), settingsCopy.unsaved);
assert.equal(buttonByText(settingsCopy.save).props.disabled, false);
buttonByText(settingsCopy.save).props.onClick();
await new Promise(resolve => setTimeout(resolve, 0));
assert.equal(writes.length, 1);
assert.equal(writes[0].expectedRevision, 4);
assert.deepEqual(writes[0].operations, [
  { op: 'set', path: ['DOT'], value: 5 },
  { op: 'set', path: ['PETALS'], value: 7 },
  { op: 'set', path: ['PUPIL'], value: 0.32 },
  { op: 'set', path: ['SPIN'], value: 0.14 },
  { op: 'set', path: ['GREY'], value: 225 },
]);
savedState = { ...savedState, PETALS: 7 };
revision = 5;
reRenderSettings();
assert.equal(statusText(), settingsCopy.saved);
assert.equal(buttonByText(settingsCopy.save).props.disabled, true);
assert.equal(buttonByText(settingsCopy.discard).props.disabled, true);

// Reset fills defaults without writing; Discard returns to saved host state.
buttonByText(settingsCopy.defaults).props.onClick();
reRenderSettings();
assert.equal(getRanges().find(input => input.props['data-setting'] === 'PETALS').props.value, 5);
assert.equal(statusText(), settingsCopy.unsaved);
buttonByText(settingsCopy.discard).props.onClick();
reRenderSettings();
assert.equal(getRanges().find(input => input.props['data-setting'] === 'PETALS').props.value, 7);
assert.equal(buttonByText(settingsCopy.save).props.disabled, true);

// Rejected write reports an error and leaves the draft savable.
getRanges().find(input => input.props['data-setting'] === 'DOT').props.onChange({ target: { value: '8' } });
reRenderSettings();
acceptWrites = false;
buttonByText(settingsCopy.save).props.onClick();
await new Promise(resolve => setTimeout(resolve, 0));
reRenderSettings();
assert.equal(writes.length, 2);
assert.equal(statusText(), settingsCopy.failed);
const errorStatus = findAll(settingsTree, node => node.props.className === 'ascii-eye-status')[0];
assert.equal(errorStatus.props['data-tone'], 'error');
assert.equal(buttonByText(settingsCopy.save).props.disabled, false);

// A read-only form is locked down end-to-end.
acceptWrites = true;
writable = false;
reRenderSettings();
assert.ok(getRanges().every(input => input.props.disabled === true));
assert.ok(buttonByText(settingsCopy.save).props.disabled === true);
assert.equal(statusText(), settingsCopy.locked);

settingsHooks.cleanupAll();

// The live preview uses the same shared drawing functions and follows draft
// values (not only the saved Host configuration).
const previewHooks = createHooks();
const previewPlugin = entry.factory(name => {
  assert.equal(name, 'react');
  return previewHooks.React;
});
let previewSettingsComponent;
previewPlugin.apply({
  effect(fn) { return fn(); },
  locale: { register() { return () => {}; } },
  slots: {
    inject(_name, callback) { return callback(); },
    register(options, component) {
      if (options.name === 'plugins.row.config') previewSettingsComponent = component;
      return () => {};
    },
  },
}, refs);
const previewSettingsTree = previewHooks.render(previewSettingsComponent, { t: key => settingsCopy[key] || key });
const previewNode = findAll(previewSettingsTree, node => typeof node.type === 'function' && node.props.values)[0];
assert.equal(previewNode.type.name, 'EyePreview');
previewHooks.reset();
const previewCanvas = createMockCanvas();
const previewProbe = { style: { color: '', fontFamily: '' } };
previewHooks.queueRefs({ current: previewCanvas }, { current: previewProbe });
previewHooks.render(previewNode.type, { values: previewNode.props.values });
const previewCleanups = previewHooks.runEffects();
assert.equal(previewCleanups.length, 1);
assert.equal(rafs.size, 1, 'the live preview animates independently');
assert.equal(previewCanvas.width, 330);
assert.equal(previewCanvas.height, 118);
const previewContext = previewCanvas.getContext();
assert.ok(previewContext.store.draws.length > 20);
assert.ok(previewContext.store.draws.every(draw => draw.text.charCodeAt(0) <= 127));
assert.ok(previewContext.store.fills.at(-1).arc.radius > 5, 'preview paints the pupil');
const previewSignature = draws => draws.map(draw => `${draw.text}${draw.x.toFixed(1)}:${draw.y.toFixed(1)}`).join('|');
const previewDefaultSignature = previewSignature(previewContext.store.draws);
previewContext.store.draws.length = 0;
previewContext.store.fills.length = 0;
previewHooks.render(previewNode.type, { values: { ...defaults, PETALS: 7 } });
previewHooks.runEffects();
assert.equal(rafs.size, 1);
assert.ok(previewContext.store.draws.length > 20, 'unsaved PETALS change redraws the preview');
assert.notEqual(previewSignature(previewContext.store.draws), previewDefaultSignature);
previewHooks.cleanupAll();
assert.equal(rafs.size, 0);

for (const { dispose } of lifecycle) dispose();
assert.equal(localeRegistration.disposed, true);
assert.deepEqual(disposedSlots.sort(), ['plugins.row.config', 'shell.overlay']);
Math.random = nativeRandom;
for (const [key, value] of Object.entries(original)) {
  if (value === undefined) delete globalThis[key];
  else Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
}
console.log('ASCII eye smoke test passed: geometry, animation, settings, themes and cleanup');
