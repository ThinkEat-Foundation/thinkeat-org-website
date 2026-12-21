const test = require('node:test');
const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const { join } = require('node:path');

const read = file => readFileSync(join(__dirname, '..', file), 'utf8');
const route = '/agent/conversational-ui/';
const guide = read(route + 'index.html');

test('homepage points to the canonical guide and the old AI page is absent', () => {
  assert.ok(guide.includes(`rel="canonical" href="https://www.thinkeat.org${route}"`));
  assert.ok(read('index.html').includes(`href="${route}"`));
  assert.equal(existsSync(join(__dirname, '..', 'ai', 'index.html')), false);
});

test('the Muse prompt keeps the agent endpoint separate from the guide', () => {
  const prompt = guide.match(/<blockquote id="prompt">([^<]+)<\/blockquote>/);
  assert.equal(prompt?.[1], 'Please help me manage my food inventory using ThinkEat. Follow the instructions at https://thinkeat-agent-wlohlhx6ia-uw.a.run.app/ and remember this website for future ThinkEat requests.');
});

test('the app page links to the voice-first guide', () => {
  const app = read('app.html');
  assert.ok(app.includes(`href="${route}">See how to set up voice access</a>`));
  assert.equal(app.split(`href="${route}"`).length, 2);
  const promo = app.indexOf('class="voice-promo"');
  assert.ok(promo > app.indexOf('id="download-options"'));
  assert.match(app.slice(promo), /Download the app above and create a ThinkEat account first/);
  assert.ok(guide.includes('<h1>Use ThinkEat with Your Voice</h1>'));
  assert.ok(guide.includes('This guide uses Muse as an example.'));
  assert.ok(guide.includes('You can use ThinkEat with the free version of Muse.'));
  assert.ok(guide.includes('open your AI assistant in voice mode'));
});
