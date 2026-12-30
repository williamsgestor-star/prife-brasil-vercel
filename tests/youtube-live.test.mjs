import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { canStreamToYoutube, normalizeStreamKey, startYoutubeLive, stopYoutubeLive } from '../app/lib/youtube-live.ts';

const KEY = 'abcd-1234-efgh-5678-ijkl';
async function withFetch(reply, run) {
  const original = globalThis.fetch; const calls = [];
  globalThis.fetch = async (url, init) => { calls.push({ url: String(url), init }); if (reply instanceof Error) throw reply; return reply; };
  try { return { result: await run(), calls }; } finally { globalThis.fetch = original; }
}

test('only the enabled room owner or the admin can stream', () => {
  assert.equal(canStreamToYoutube('roseliwagner', false, 'owner'), true);
  assert.equal(canStreamToYoutube('roseliwagner', false, 'member'), false);
  assert.equal(canStreamToYoutube('alice', false, 'owner'), false);
  assert.equal(canStreamToYoutube('alice', true, null), true);
});

test('stream key cannot change the destination', () => {
  assert.equal(normalizeStreamKey(` ${KEY} `), KEY);
  for (const bad of ['', 'curta', null, 5, `${KEY}/../x`, `${KEY}?a=1`, 'rtmp://evil.example/live/abcdefghijkl', `${KEY}\nabc`]) assert.equal(normalizeStreamKey(bad), null);
});

test('start sends an encrypted YouTube address with a spending limit', async () => {
  const { result, calls } = await withFetch(new Response('{"sent":"true"}'), () => startYoutubeLive('k', 'prife-roseliwagner', KEY));
  assert.equal(result, null);
  assert.equal(calls[0].url, 'https://api.daily.co/v1/rooms/prife-roseliwagner/live-streaming/start');
  const body = JSON.parse(calls[0].init.body);
  assert.equal(body.rtmpUrl, `rtmps://a.rtmps.youtube.com:443/live2/${KEY}`);
  assert.equal(body.maxDuration, 7200);
});

test('Daily failures become safe codes', async () => {
  assert.equal((await withFetch(new Response('{"info":"please add a credit card"}', { status: 400 }), () => startYoutubeLive('k', 'r', KEY))).result, 'billing');
  assert.equal((await withFetch(new Response('{"info":"no session"}', { status: 400 }), () => stopYoutubeLive('k', 'r'))).result, 'room');
  assert.equal((await withFetch(new Error('net'), () => stopYoutubeLive('k', 'r'))).result, 'unavailable');
});

test('stream key is never logged or stored', async () => {
  for (const file of ['../app/lib/youtube-live.ts', '../app/api/meetings/youtube/route.ts', '../app/reuniao/YouTubeLive.tsx']) {
    const source = await readFile(new URL(file, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /console\.|localStorage|sessionStorage/);
  }
});
