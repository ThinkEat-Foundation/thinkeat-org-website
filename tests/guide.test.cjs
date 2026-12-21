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
