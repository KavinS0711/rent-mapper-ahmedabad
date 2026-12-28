/* Tests the script inside index.html. It runs unchanged, with stand-ins for the
   page, Leaflet and Supabase, so nothing goes over the network. How the map
   looks and feels still needs checking in a browser. */

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const [, source] = html.match(/<script>([\s\S]*?)<\/script>/);

/** A stand-in for a page element that remembers its listeners, so tests can fire them. */
function createElement() {
  const parts = new Map();
  const listeners = {};
  return {
    value: '', textContent: '', innerHTML: '', className: '', hidden: false, disabled: false,
    style: { setProperty() {} }, dataset: {}, offsetHeight: 50,
    addEventListener: (type, fn) => { (listeners[type] ??= []).push(fn); },
    fire: (type, event = {}) => Promise.all((listeners[type] ?? []).map((fn) => fn(event))),
    querySelector(selector) {
      if (!parts.has(selector)) parts.set(selector, createElement());
      return parts.get(selector);
    },
    querySelectorAll: () => [],
    setAttribute() {}, focus() {}, setSelectionRange(start) { this.selectionStart = start; },
  };
}

/** Great-circle distance in metres, on the same size of Earth as Leaflet uses. */
function distance([lat1, lng1], [lat2, lng2]) {
  const rad = Math.PI / 180;
  const h = Math.sin(((lat2 - lat1) * rad) / 2) ** 2
    + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

const latLng = (lat, lng) => ({ lat, lng, wrap: () => latLng(lat, lng), distanceTo: (to) => distance([lat, lng], to) });

/** Loads a fresh copy of the page's script. */
async function loadPage({ pins = [], insertError = null } = {}) {
  const inserted = [];
  const elements = new Map();
  const mapListeners = {};
  let popup = null; // what the last popup on the map shows

  // Any Leaflet object: every method returns the object, so calls can be chained
  const layer = (extra = {}) => {
    const proxy = new Proxy(extra, {
      get: (target, key) => (key in target ? target[key] : key === 'then' ? undefined : () => proxy),
    });
    return proxy;
  };
  const map = layer({
    on: (type, fn) => { mapListeners[type] = fn; },
    getContainer: createElement,
  });
  const newForm = () => Object.assign(createElement(), { rent: createElement(), bedrooms: createElement() });
  const get = (key) => {
    if (!elements.has(key)) elements.set(key, createElement());
    return elements.get(key);
  };

  const context = vm.createContext({
    console, URLSearchParams, setTimeout: () => 0, clearTimeout() {},
    localStorage: { getItem: () => '1', setItem() {} },
    ResizeObserver: class { observe() {} },
    document: {
      getElementById: get, querySelector: get, documentElement: createElement(), createElement: newForm,
    },
    supabase: {
      createClient: () => ({
        from: () => ({
          select: async () => ({ data: pins, error: null }),
          insert: async (pin) => { inserted.push({ ...pin }); return { error: insertError }; },
        }),
      }),
    },
    L: {
      map: () => map,
      tileLayer: () => layer(),
      circle: () => layer(),
      circleMarker: () => layer({ shown: false, addTo() { this.shown = true; }, remove() { this.shown = false; } }),
      popup: () => layer({ setContent(content) { popup = content; return this; } }),
      layerGroup: () => layer(),
      DomUtil: { create: createElement },
      DomEvent: { on() {}, stopPropagation() {}, disableClickPropagation() {}, disableScrollPropagation() {} },
      Control: { extend: (methods) => class { addTo() { methods.onAdd(); return this; } remove() {} } },
    },
  });
  vm.runInContext(source, context, { filename: 'index.html' });
  await new Promise(setImmediate); // let loadPins() finish

  const run = (code) => vm.runInContext(code, context);
  return {
    run, inserted,
    error: () => get('error').textContent,
    pinCount: () => get('pin-count').textContent,
    statsAt(lat, lng) {
      run('showAreaStats')(latLng(lat, lng));
      return popup;
    },
    async addPinAt(lat, lng, rent, bedrooms) {
      mapListeners.click({ latlng: latLng(lat, lng) });
      popup.rent.value = rent;
      popup.bedrooms.value = bedrooms;
      await popup.fire('submit', { preventDefault() {} });
    },
  };
}

const pin = (rent, bedrooms = 2, lat = 23.037, lng = 72.56) => ({ lat, lng, rent, bedrooms });

/** The pins from seed.sql, which describes in words what the page should show for them. */
const seedPins = [...fs.readFileSync(path.join(__dirname, '..', 'seed.sql'), 'utf8')
  .split('-- To remove')[0]
  .matchAll(/^ {2}\(([\d.]+), ([\d.]+), +(\d+), (\d)\)/gm)]
  .map(([, lat, lng, rent, bedrooms]) => ({ lat, lng, rent, bedrooms }));

test('median of odd, even and unsorted lists', async () => {
  const { run } = await loadPage();
  const median = run('median');
  assert.equal(median([5]), 5);
  assert.equal(median([30, 10, 20]), 20);
  assert.equal(median([100000, 9000, 10000]), 10000, 'sorted as numbers, not as text');
  const values = [3, 1, 2];
  median(values);
  assert.deepEqual(values, [3, 1, 2], 'leaves the list as it was');
});

test('typed rent is read with or without commas', async () => {
  const { run } = await loadPage();
  const parseRent = run('parseRent');
  assert.equal(parseRent('2,50,000'), 250000);
  assert.equal(parseRent('₹ 25,000'), 25000);
  assert.equal(parseRent('25000'), 25000);
  assert.equal(parseRent(''), 0);
  assert.equal(parseRent('abc'), 0);
});

test('rent gets Indian commas as you type, and the cursor keeps its place', async () => {
  const { run } = await loadPage();
  const type = async (value, caret = value.length) => {
    const input = Object.assign(createElement(), { value, selectionStart: caret });
    run('formatRentAsTyped')(input);
    await input.fire('input');
    return [input.value, input.selectionStart];
  };
  assert.deepEqual(await type('250000'), ['2,50,000', 8]);
  assert.deepEqual(await type('250000', 3), ['2,50,000', 4]);
  assert.deepEqual(await type('007'), ['7', 1]);
  assert.deepEqual(await type('abc'), ['', 0]);
  assert.equal((await type('123456789'))[0], '12,34,567');
});

test('each colour band starts exactly at its lower limit', async () => {
  const { run } = await loadPage();
  const color = run('rentColor');
  const bands = [[1000, 14999], [15000, 29999], [30000, 59999], [60000, 1000000]];
  for (const [low, high] of bands) assert.equal(color(low), color(high), `${low} to ${high}`);
  assert.equal(new Set(bands.map(([low]) => color(low))).size, 4);
});

test('the sample pins give the medians that seed.sql promises', async () => {
  assert.equal(seedPins.length, 10);
  const page = await loadPage({ pins: seedPins });
  const stats = page.statsAt(23.037, 72.56);
  assert.match(stats, /<td>1 bed<\/td><td>₹15,000<\/td><td>3<\/td>/);
  assert.match(stats, /<td>2 bed<\/td><td>₹26,500<\/td><td>4<\/td>/);
  assert.doesNotMatch(stats, /<td>0 bed/, 'only 2 pins, so hidden');
  assert.doesNotMatch(stats, /<td>6 bed/, 'too far away');
  assert.equal(page.pinCount(), '10 rents shared');
});

test('fewer than 3 nearby pins never show a median', async () => {
  const page = await loadPage({ pins: [pin(20000), pin(30000), pin(40000, 2, 23.047)] }); // the third is 1.1 km away
  assert.match(page.statsAt(23.037, 72.56), /Not enough pins nearby/);
});

test('filters hide pins but leave the medians alone', async () => {
  const page = await loadPage({ pins: [pin(10000), pin(20000), pin(30000), pin(20000, 3)] });
  page.run('filters.max = null'); // the stand-in slider has no starting position
  const shown = () => page.run('applyFilters(); pins.filter((p) => p.marker.shown).map((p) => p.rent).join()');
  assert.equal(shown(), '10000,20000,30000,20000');
  page.run('filters.beds.delete(3)');
  assert.equal(shown(), '10000,20000,30000');
  page.run('filters.min = 20000; filters.max = 20000');
  assert.equal(shown(), '20000', 'both limits are included');
  assert.match(page.statsAt(23.037, 72.56), /₹20,000<\/td><td>3</);
});

test('a new pin is rounded to 3 decimal places before it is sent', async () => {
  const page = await loadPage();
  await page.addPinAt(23.0371234, 72.5609876, '25,000', '2');
  assert.deepEqual(page.inserted, [{ lat: 23.037, lng: 72.561, rent: 25000, bedrooms: 2 }]);
  assert.equal(page.pinCount(), '1 rent shared');
});

test('rent outside ₹1,000 to ₹10,00,000 is never sent', async () => {
  const page = await loadPage();
  for (const rent of ['', '999', '10,00,001']) {
    await page.addPinAt(23.037, 72.56, rent, '2');
    assert.match(page.error(), /between ₹1,000 and ₹10,00,000/, rent);
  }
  assert.equal(page.inserted.length, 0);
  for (const rent of ['1,000', '10,00,000']) await page.addPinAt(23.037, 72.56, rent, '2');
  assert.equal(page.inserted.length, 2);
});

test('a pin the database refuses is not drawn', async () => {
  const page = await loadPage({ insertError: { message: 'Too many pins, try again later' } });
  await page.addPinAt(23.037, 72.56, '25,000', '2');
  assert.match(page.error(), /Too many pins/);
  assert.equal(page.run('pins.length'), 0);
});
