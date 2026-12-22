import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ACTIONS, MAP, POTS, WIDTH, act, isValid, newGame, reachable, walkable } from '../src/world.js';
import { SPRITES } from '../src/sprites.js';
import { render } from '../src/render.js';
import { isNight } from '../src/scene.js';
import { createApp, createStore } from '../src/server.js';

const at = (x, y, extra = {}) => ({ ...newGame(), x, y, pots: [{ x: 0, y: 3 }], ...extra });

test('지도와 도트 그림의 크기가 맞는다', () => {
  assert.ok(MAP.every((row) => row.length === WIDTH));
  for (const [name, rows] of Object.entries(SPRITES)) {
    assert.ok(rows.every((r) => r.length === rows.length), name);
  }
});

test('걸을 수 있는 칸은 모두 갈 수 있다', () => {
  const total = MAP.flatMap((r, y) => [...r].filter((_, x) => walkable(x, y))).length;
  assert.equal(reachable().length, total);
});

test('이동하고, 막힌 곳에서는 방향만 바뀐다', () => {
  const moved = act(at(7, 4), 'left');
  assert.deepEqual([moved.x, moved.y, moved.steps], [6, 4, 1]);
  const wall = act(at(7, 3), 'up');
  assert.deepEqual([wall.x, wall.y, wall.steps, wall.dir], [7, 3, 0, 'up']);
  assert.equal(act(at(0, 3), 'left').x, 0);
});

test('대장간에서 A를 누르면 페이지가 넘어가고 처음으로 돌아온다', () => {
  let s = act(at(2, 3), 'up');
  s = act(s, 'a');
  const first = s.message;
  for (let i = 1; i < s.talk.pages; i += 1) {
    s = act(s, 'a');
    assert.notDeepEqual(s.message, first);
  }
  assert.deepEqual(act(s, 'a').message, first);
});

test('마지막 물감을 주우면 완성되고 새 물감이 나온다', () => {
  const s = act(at(7, 4, { pots: [{ x: 8, y: 4 }] }), 'right');
  assert.equal(s.clears, 1);
  assert.equal(s.pots.length, POTS);
  assert.ok(s.pots.every((p) => p.x !== 8 || p.y !== 4));
});

test('무작위로 오래 플레이해도 상태가 유효하다', () => {
  let s = newGame();
  for (let i = 0; i < 20000; i += 1) {
    s = act(s, ACTIONS[Math.floor(Math.random() * ACTIONS.length)]);
    assert.ok(isValid(s));
  }
  assert.ok(s.clears > 0);
});

test('모든 문구의 글자가 폰트에 들어 있다', () => {
  const have = new Set(readFileSync(new URL('../assets/font-chars.txt', import.meta.url), 'utf8'));
  const need = ['content.js', 'play.js', 'play.html'].map((f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')).join('').match(/[^\x00-\x7F]/g);
  assert.deepEqual([...new Set(need)].filter((c) => !have.has(c)), []);
});

test('밤낮은 한국 시간 기준', () => {
  assert.equal(isNight(new Date('2026-01-01T03:00:00Z')), false);
  assert.equal(isNight(new Date('2026-01-01T12:00:00Z')), true);
});

test('손상된 저장 파일은 백업하고 새로 시작한다', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'village-')), 'save.json');
  writeFileSync(file, '{oops');
  assert.ok(isValid(createStore(file).get()));
  assert.equal(readFileSync(`${file}.broken`, 'utf8'), '{oops');
});

test('HTTP: 이동 후 프로필로 돌아가고 저장된다', async (t) => {
  const file = join(mkdtempSync(join(tmpdir(), 'village-')), 'save.json');
  const app = createApp({ store: createStore(file), profileUrl: 'https://example.com/me', cooldownMs: 60000 });
  await new Promise((r) => app.listen(0, r));
  t.after(() => app.close());
  const go = (path, headers = {}, method = 'GET') => fetch(`http://127.0.0.1:${app.address().port}${path}`, {
    method, redirect: 'manual', headers: { 'user-agent': 'Mozilla/5.0', ...headers },
  });
  const steps = () => createStore(file).get().steps;

  await go('/go/down', { 'user-agent': 'Googlebot' });
  await go('/go/down', { 'sec-purpose': 'prefetch' });
  await go('/go/down', {}, 'HEAD');
  assert.equal(steps(), 0);

  const res = await go('/go/down');
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), 'https://example.com/me');
  assert.equal(steps(), 1);
  await go('/go/down');
  assert.equal(steps(), 1, '연타는 무시한다');

  const svg = await go('/screen.svg');
  assert.match(svg.headers.get('content-type'), /image\/svg\+xml/);
  assert.match(svg.headers.get('cache-control'), /no-store/);
  assert.equal((await go('/go/constructor')).status, 404);
  assert.equal((await go('/go/up', {}, 'POST')).status, 405);
});

test('문구의 특수문자를 이스케이프한다', () => {
  assert.ok(!render(at(7, 4, { message: ['<script>'] })).includes('<script>'));
});

test('실시간: 이동하면 접속자에게 바로 전달되고, 잘못된 요청은 거절한다', async (t) => {
  const file = join(mkdtempSync(join(tmpdir(), 'village-')), 'save.json');
  const store = createStore(file);
  const app = createApp({ store, profileUrl: 'https://example.com' });
  await new Promise((r) => app.listen(0, r));
  t.after(() => { app.stopRealtime(); app.close(); });
  const base = `http://127.0.0.1:${app.address().port}`;
  const post = (body, type = 'application/json') => fetch(`${base}/act`, { method: 'POST', headers: { 'content-type': type }, body });

  const reader = (await fetch(`${base}/events`)).body.pipeThrough(new TextDecoderStream()).getReader();
  assert.match((await reader.read()).value, /"viewers":1/);

  const res = await post('["down","down"]');
  assert.equal(res.status, 200);
  assert.equal((await res.json()).state.steps, 2);
  assert.match((await reader.read()).value, /"steps":2/);
  await reader.cancel();

  assert.equal((await post('["down"]', 'text/plain')).status, 415);
  assert.equal((await post('["constructor"]')).status, 400);
  assert.equal((await post('{oops')).status, 400);
  assert.equal((await post('x'.repeat(5000))).status, 413);
  assert.equal(store.get().steps, 2);

  const many = JSON.stringify(Array(8).fill('a'));
  const codes = await Promise.all(Array.from({ length: 6 }, () => post(many).then((r) => r.status)));
  assert.ok(codes.includes(429), '지나치게 빠른 요청은 제한한다');
});

test('게임 페이지와 필요한 파일만 공개한다', async (t) => {
  const file = join(mkdtempSync(join(tmpdir(), 'village-')), 'save.json');
  const app = createApp({ store: createStore(file), profileUrl: 'https://example.com' });
  await new Promise((r) => app.listen(0, r));
  t.after(() => { app.stopRealtime(); app.close(); });
  const status = async (path) => (await fetch(`http://127.0.0.1:${app.address().port}${path}`)).status;
  for (const path of ['/play', '/font.woff2', '/js/play.js', '/js/world.js', '/js/content.js', '/js/sprites.js', '/js/scene.js']) {
    assert.equal(await status(path), 200, path);
  }
  for (const path of ['/js/server.js', '/data/save.json', '/js/..%2fserver.js']) assert.equal(await status(path), 404, path);
});
