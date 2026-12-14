/* Run from the repository root: node --test tests/analytics.test.cjs */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '..', 'analytics.js'), 'utf8');
const configSource = fs.readFileSync(path.join(__dirname, '..', 'analytics-config.js'), 'utf8');
const IOS = 'https://apps.apple.com/us/app/thinkeat/id6796200052';
const ANDROID = 'https://play.google.com/store/apps/details?id=com.thinkeat.ai&hl=en_US';
const GA = 'G-87F9GWFM7L', ADS = 'AW-18586338069';
const IOS_TARGET = ADS + '/Z-BrCNODocsdEJWG1J5F';
const ANDROID_TARGET = ADS + '/6XfiCNaDocsdEJWG1J5F';

function boot({ choice = null, legacy = null, gpc = false, settings = {} } = {}) {
  const stored = new Map();
  if (choice !== null) stored.set('thinkeat.website.consent.v2', choice);
  if (legacy !== null) stored.set('thinkeat.analytics.consent.v1', legacy);
  const appended = [], panels = [], listeners = {};
  let reloads = 0;
  function element(tag) {
    const controls = {};
    return {
      tag, addEventListener(name, fn) { this[name] = fn; },
      setAttribute() {}, remove() {},
      querySelector(selector) {
        if (gpc && selector === '.te-consent__allow') return null;
        return controls[selector] ||= element('button');
      }
    };
  }
  const document = {
    readyState: 'complete', cookie: '',
    head: { appendChild(el) { appended.push(el); } },
    body: { appendChild(el) { panels.push(el); } },
    querySelector() { return null; },
    createElement: element,
    addEventListener(name, fn) { listeners[name] = fn; }
  };
  const window = {
    location: { href: 'https://www.thinkeat.org/?gclid=example', origin: 'https://www.thinkeat.org',
      hostname: 'www.thinkeat.org', reload() { reloads++; } },
    localStorage: { getItem(key) { return stored.get(key) ?? null; }, setItem(key, value) { stored.set(key, value); } }
  };
  const context = { window, document, navigator: { globalPrivacyControl: gpc }, URL };
  vm.runInNewContext(configSource, context);
  Object.assign(window.THINKEAT_ANALYTICS, settings);
  vm.runInNewContext(source, context);
  const calls = () => Array.from(window.dataLayer || [], args => Array.from(args));
  return {
    calls, events: () => calls().filter(c => c[0] === 'event'),
    configs: () => calls().filter(c => c[0] === 'config'),
    scripts: () => appended.filter(el => el.tag === 'script'),
    reloads: () => reloads,
    choose(selector) { panels[panels.length - 1].querySelector(selector).click(); },
    click(href, id = '') {
      const anchor = { href, id };
      let prevented = false;
      listeners.click({ target: { closest(selector) { return selector === 'a[href]' ? anchor : null; } },
        preventDefault() { prevented = true; } });
      assert.equal(prevented, false);
    }
  };
}
function assertEvents(b, name, target) {
  const events = b.events();
  assert.equal(events.length, target ? 2 : 1);
  assert.equal(events[0][1], name);
  assert.equal(events[0][2].send_to, GA);
  if (target) {
    assert.equal(events[1][1], 'conversion');
    assert.equal(events[1][2].send_to, target);
  }
}
test('one library, two configured destinations; no conversion on page load', () => {
  const b = boot({ choice: 'all' });
  assert.equal(b.scripts().length, 1);
  assert.ok(b.scripts()[0].src.endsWith(GA));
  assert.equal(b.configs().length, 2);
  assert.equal(b.configs()[0][1], GA);
  assert.equal(b.configs()[1][1], ADS);
  assert.equal(b.events().length, 0);
  assert.ok(b.calls().findIndex(c => c[0] === 'consent') < b.calls().findIndex(c => c[0] === 'config'));
});
test('iOS and Android clicks route to distinct Ads labels and preserve GA4', () => {
  for (const [url, name, target] of [[IOS, 'ios_app_store_click', IOS_TARGET], [ANDROID, 'android_play_store_click', ANDROID_TARGET]]) {
    const b = boot({ choice: 'all' }); b.click(url); assertEvents(b, name, target);
    assert.equal(b.events()[0][2].link_url, url);
  }
});
test('unrelated links do not convert; donation clicks remain GA4-only', () => {
  const b = boot({ choice: 'all' });
  for (const url of ['https://example.org/', 'https://apps.apple.com/us/app/other/id1', 'https://play.google.com/store/apps/details?id=other.app']) b.click(url);
  assert.equal(b.events().length, 0);
  b.click('https://www.thinkeat.org/donate.html');
  assertEvents(b, 'donate_link_click', null);
});
test('analytics-only, legacy consent and Global Privacy Control never configure native Ads', () => {
  for (const options of [{ choice: 'analytics' }, { legacy: 'allowed' }, { choice: 'all', gpc: true }]) {
    const b = boot(options); assert.equal(b.configs().length, 1);
    b.click(IOS); assertEvents(b, 'ios_app_store_click', null);
  }
});
test('declined and undecided GPC block Google library and click events', () => {
  for (const options of [{ choice: 'declined' }, { gpc: true }]) {
    const b = boot(options); assert.equal(b.scripts().length, 0);
    assert.equal(b.configs().length, 0); b.click(ANDROID); assert.equal(b.events().length, 0);
  }
});
test('undecided retains denied global and granted US defaults before config', () => {
  const b = boot();
  const defaults = b.calls().filter(c => c[0] === 'consent' && c[1] === 'default');
  assert.equal(defaults.length, 2); assert.equal(defaults[0][2].ad_storage, 'denied');
  assert.equal(defaults[1][2].ad_storage, 'granted'); assert.equal(defaults[1][2].region[0], 'US');
  b.click(ANDROID); assertEvents(b, 'android_play_store_click', ANDROID_TARGET);
});
test('accepting all from a legacy analytics choice adds Ads without a second library', () => {
  const b = boot({ legacy: 'allowed' }); b.choose('.te-consent__allow');
  assert.equal(b.configs().length, 2); assert.equal(b.scripts().length, 1);
  b.click(IOS); assertEvents(b, 'ios_app_store_click', IOS_TARGET);
});
test('withdrawal suppresses future native events immediately and requests reload', () => {
  const b = boot(); b.choose('.te-consent__analytics'); assert.equal(b.reloads(), 1);
  b.click(IOS); assert.equal(b.events().length, 0);
  assert.equal(b.calls().filter(c => c[0] === 'consent').pop()[2].ad_storage, 'denied');
});
test('Ads-only kill switch or invalid identifiers preserve analytics', () => {
  for (const settings of [{ adsEnabled: false }, { adsConversionId: 'bad' }, { adsConversionLabels: {} }, { adsConversionLabels: { ios: 'same', android: 'same' } }]) {
    const b = boot({ choice: 'all', settings }); assert.equal(b.configs().length, 1);
    b.click(ANDROID); assertEvents(b, 'android_play_store_click', null);
  }
});
