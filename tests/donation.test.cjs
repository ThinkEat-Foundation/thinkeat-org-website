/* Run from the repository root: node --test tests/donation.test.cjs */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '..', 'donation.js'), 'utf8');
const ids = ['zelle-recipient', 'zelle-name', 'zelle-qr', 'zelle-active', 'zelle-pending', 'zelle-copy', 'zelle-copy-status', 'venmo-handle', 'venmo-link', 'venmo-qr', 'venmo-active', 'venmo-pending'];
const zelle = { enabled: true, recipient: 'test@example.invalid', recipientName: 'Test organization', qrImage: 'assets/test-zelle.png' };
const venmo = { enabled: true, handle: '@test-profile', profileUrl: 'https://venmo.com/u/test-profile', qrImage: 'assets/test-venmo.png' };
function render(config, clipboard) {
  const elements = Object.fromEntries(ids.map(id => [id, {
    hidden: /-active$|-qr$|-copy$/.test(id), textContent: '', listeners: {},
    addEventListener(event, callback) { this.listeners[event] = callback; }
  }]));
  vm.runInNewContext(source, { window: { THINKEAT_DONATIONS: config }, document: { getElementById: id => elements[id] }, navigator: { clipboard }, URL });
  return elements;
}
function expectActive(elements, channel, active) {
  assert.equal(elements[channel + '-active'].hidden, !active);
  assert.equal(elements[channel + '-pending'].hidden, active);
}
test('global approval is required, even with valid-looking configuration', () => {
  for (const approval of [undefined, false, 'true']) {
    const el = render({ launchApproved: approval, zelle, venmo });
    expectActive(el, 'zelle', false); expectActive(el, 'venmo', false);
    assert.equal(el['venmo-link'].href, undefined);
  }
});
test('blank or missing channel data stays inactive', () => {
  for (const config of [undefined, { launchApproved: true }, { launchApproved: true, zelle: { enabled: true }, venmo: { enabled: true } }]) {
    const el = render(config); expectActive(el, 'zelle', false); expectActive(el, 'venmo', false);
  }
});
test('Zelle can be enabled independently', () => {
  const el = render({ launchApproved: true, zelle });
  expectActive(el, 'zelle', true); expectActive(el, 'venmo', false);
  assert.equal(el['zelle-recipient'].textContent, zelle.recipient);
  assert.equal(el['zelle-name'].textContent, zelle.recipientName);
});
test('Venmo can be enabled independently', () => {
  const el = render({ launchApproved: true, venmo });
  expectActive(el, 'venmo', true); expectActive(el, 'zelle', false);
  assert.equal(el['venmo-link'].href, venmo.profileUrl);
});
test('both methods can be enabled together', () => {
  const el = render({ launchApproved: true, zelle, venmo });
  expectActive(el, 'zelle', true); expectActive(el, 'venmo', true);
});
test('invalid Zelle recipient or missing name stays inactive', () => {
  for (const changes of [{ recipient: '' }, { recipient: 'not-an-address' }, { recipientName: '' }, { enabled: false }]) {
    expectActive(render({ launchApproved: true, zelle: { ...zelle, ...changes } }), 'zelle', false);
  }
});
test('unsafe or incomplete Venmo URLs and handles stay inactive', () => {
  for (const profileUrl of ['', 'javascript:alert(1)', 'http://venmo.com/u/test-profile', 'https://venmo.com.evil.invalid/u/test-profile', 'https://venmo.com@evil.invalid/u/test-profile', 'https://user@venmo.com/u/test-profile', 'https://venmo.com:444/u/test-profile', 'https://venmo.com/']) {
    const el = render({ launchApproved: true, venmo: { ...venmo, profileUrl } });
    expectActive(el, 'venmo', false); assert.equal(el['venmo-link'].href, undefined);
  }
  expectActive(render({ launchApproved: true, venmo: { ...venmo, handle: '' } }), 'venmo', false);
});
test('QR stays hidden until loaded and hides after a load error', () => {
  const el = render({ launchApproved: true, zelle, venmo });
  for (const channel of ['zelle', 'venmo']) {
    const qr = el[channel + '-qr']; assert.equal(qr.hidden, true);
    qr.listeners.load(); assert.equal(qr.hidden, false);
    qr.listeners.error(); assert.equal(qr.hidden, true);
  }
});
test('nonlocal or traversing QR image paths are not assigned', () => {
  for (const qrImage of ['https://evil.invalid/qr.png', 'assets/../qr.png', 'assets/qr.svg', '']) {
    const el = render({ launchApproved: true, zelle: { ...zelle, qrImage } });
    assert.equal(el['zelle-qr'].src, undefined); assert.equal(el['zelle-qr'].hidden, true);
  }
});
test('clipboard is optional; copy success and failure report status', async () => {
  assert.equal(render({ launchApproved: true, zelle })['zelle-copy'].hidden, true);
  let copied;
  const el = render({ launchApproved: true, zelle }, { writeText: async value => { copied = value; } });
  assert.equal(el['zelle-copy'].hidden, false); el['zelle-copy'].listeners.click(); await Promise.resolve();
  assert.equal(copied, zelle.recipient); assert.equal(el['zelle-copy-status'].textContent, 'Recipient copied.');
  const failure = render({ launchApproved: true, zelle }, { writeText: async () => { throw Error('blocked'); } });
  failure['zelle-copy'].listeners.click(); await Promise.resolve();
  assert.match(failure['zelle-copy-status'].textContent, /Copy unavailable/);
});
