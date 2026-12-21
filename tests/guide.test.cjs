const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const read = file => readFileSync(join(__dirname, '..', file), 'utf8');
const route = '/agent/conversational-ui/';
const guide = read(route + 'index.html');

test('homepage and legacy guide forward to the canonical guide', () => {
  const legacy = read('ai/index.html');
  for (const page of [legacy, guide]) {
    assert.ok(page.includes(`rel="canonical" href="https://www.thinkeat.org${route}"`));
  }
  assert.ok(read('index.html').includes(`href="${route}"`));
  assert.ok(legacy.includes(`http-equiv="refresh" content="0; url=${route}"`));
  assert.ok(legacy.includes(`<a href="${route}">`));
});

test('the Muse prompt keeps the agent endpoint separate from the guide', () => {
  const prompt = guide.match(/<blockquote id="prompt">([^<]+)<\/blockquote>/);
  assert.equal(prompt?.[1], 'Please help me manage my food inventory using ThinkEat. Follow the instructions at https://thinkeat-agent-wlohlhx6ia-uw.a.run.app/ and remember this website for future ThinkEat requests.');
});
