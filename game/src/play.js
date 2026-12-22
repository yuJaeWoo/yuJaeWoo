// 브라우저에서 도는 실시간 게임. 누르는 즉시 화면에서 움직이고, 서버 결과로 맞춘다.
import { ACTIONS, MAP, POTS, act, walkable } from './world.js';
import { COLORS, SPRITES } from './sprites.js';
import { BUILDINGS, DEFS, FIELD, GROUND, T, W, isNight, nightfall, use } from './scene.js';
import { LABELS, LINKS } from './content.js';

const STEP_MS = 170;
const MAX_WAITING = 8;
const DELTA = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const $ = (id) => document.getElementById(id);
const ctx = $('game').getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ---- 상태: confirmed(서버) 위에 아직 확인받지 못한 행동을 얹은 것이 화면(state)이다.
let confirmed = null;
let state = null;
let sending = [];
let waiting = [];
let missed = null; // 전송 중에 도착한 다른 소식
const walk = { x: 0, y: 0, fromX: 0, fromY: 0, start: -Infinity };

function predict(from, action) {
  const next = act(from, action);
  // 새 물감의 위치는 서버만 안다.
  return next.clears === from.clears ? next : { ...next, pots: [] };
}

function refresh() {
  const next = [...sending, ...waiting].reduce(predict, confirmed.state);
  if (!state || next.x !== walk.x || next.y !== walk.y) {
    const now = performance.now();
    const [x, y] = position(now);
    const near = state && Math.abs(next.x - x) + Math.abs(next.y - y) < 3;
    Object.assign(walk, { fromX: near ? x : next.x, fromY: near ? y : next.y, x: next.x, y: next.y, start: near ? now : -Infinity });
  }
  state = next;
  showText();
}

function receive(message) {
  confirmed = message;
  if (message.viewers) $('status').textContent = `지금 ${message.viewers}명이 함께하는 중`;
  refresh();
}

async function flush() {
  if (sending.length || !waiting.length) return;
  sending = waiting;
  waiting = [];
  let answer = null;
  try {
    const res = await fetch('/act', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sending) });
    if (res.ok || res.status === 429) answer = await res.json();
  } catch { /* 아래에서 연결 끊김으로 처리한다 */ }
  sending = [];
  if (answer) {
    receive(missed && missed.rev > answer.rev ? missed : answer);
  } else {
    waiting = [];
    $('status').textContent = '서버와 연결이 끊겼습니다';
    if (missed) receive(missed);
    else refresh();
  }
  missed = null;
  flush();
}

function perform(action) {
  if (!state || waiting.length >= MAX_WAITING) return;
  waiting.push(action);
  refresh();
  flush();
}

let events;
function listen() {
  events?.close();
  events = new EventSource('/events');
  events.onmessage = (e) => {
    const message = JSON.parse(e.data);
    if (sending.length) missed = message;
    else receive(message);
  };
  events.onerror = () => { $('status').textContent = '다시 연결하는 중...'; };
}
// 보지 않는 탭은 연결을 놓아준다.
document.addEventListener('visibilitychange', () => {
  held.length = 0;
  if (document.hidden) events?.close();
  else listen();
});

// ---- 입력
const KEYS = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Space: 'a', Enter: 'a', KeyZ: 'a',
};
const held = []; // 누르고 있는 방향. 마지막에 누른 것이 우선이다.

function press(action) {
  if (action === 'a') return perform('a');
  if (!held.includes(action)) held.push(action);
  // 걷는 중이면 도착했을 때 이어서 움직이므로 여기서는 멈춰 있을 때만 처리한다.
  if (!walking(performance.now())) perform(action);
}
function release(action) {
  const i = held.indexOf(action);
  if (i >= 0) held.splice(i, 1);
}

addEventListener('keydown', (e) => {
  const action = KEYS[e.code];
  if (!action || e.ctrlKey || e.metaKey || e.altKey) return;
  if (action === 'a' && e.target.closest?.('a, button')) return;
  e.preventDefault();
  if (!e.repeat) press(action);
});
addEventListener('keyup', (e) => release(KEYS[e.code]));
addEventListener('blur', () => { held.length = 0; });

const PAD = {
  up: 'M9 6h2v1h1v1h1v1h1v1H6V9h1V8h1V7h1z', down: 'M6 6h8v1h-1v1h-1v1h-1v1H9V9H8V8H7V7H6z',
  left: 'M11 4h1v8h-1v-1h-1v-1H9V9H8V7h1V6h1V5h1z', right: 'M8 4h1v1h1v1h1v1h1v2h-1v1h-1v1H9v1H8z',
  a: 'M8 5h4v1h1v6h-2v-2H9v2H7V6h1zM9 7v2h2V7z',
};
for (const button of document.querySelectorAll('[data-act]')) {
  const action = button.dataset.act;
  const [face, dark] = action === 'a' ? ['#e4405f', '#a3263f'] : ['#0a66c2', '#074583'];
  button.innerHTML = `<svg viewBox="0 0 20 20" shape-rendering="crispEdges" aria-hidden="true"><path d="M1 0h18v1h1v18h-1v1H1v-1H0V1h1z" fill="#000"/><path d="M1 1h18v18H1z" fill="${dark}"/><path d="M1 1h18v15H1z" fill="${face}"/><path d="${PAD[action]}" fill="#fff" fill-rule="evenodd"/></svg>`;
  button.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    press(action);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, () => release(action));
  button.addEventListener('contextmenu', (e) => e.preventDefault());
  // 키보드나 화면 낭독기로 누른 경우. 포인터로 누른 것은 위에서 이미 처리했다.
  button.addEventListener('click', (e) => { if (e.detail === 0 && ACTIONS.includes(action)) perform(action); });
}

// ---- 글자
let said = '';
let saidAt = 0;
function showText() {
  const n = (v) => v.toLocaleString('en-US');
  $('steps').textContent = `${LABELS.steps} ${n(state.steps)}`;
  $('pots').textContent = `${LABELS.pots} ${POTS - state.pots.length}/${POTS}`;
  $('clears').textContent = `${LABELS.clears} ${n(state.clears)}`;
  $('page').textContent = state.talk?.pages > 1 ? `${state.talk.page + 1}/${state.talk.pages}` : '';
  const link = LINKS[state.talk?.thing];
  $('link').hidden = !link;
  if (link) {
    $('link').textContent = link.label;
    $('link').href = link.url;
  }
  const message = state.message.join('\n');
  if (message === said) return;
  said = message;
  saidAt = performance.now();
  $('say').textContent = message;
}

// ---- 그리기
function picture(body) {
  const img = new Image();
  img.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${FIELD}" shape-rendering="crispEdges"><defs>${DEFS}</defs>${body}</svg>`)}`;
  return img;
}
const places = (tile) => MAP.flatMap((row, y) => [...row].flatMap((t, x) => (t === tile ? [[x, y]] : [])));
const put = (tile, id) => places(tile).map(([x, y]) => use(id, x * T, y * T)).join('');
const scenery = picture(GROUND + put('T', 'tree') + put('M', 'mailbox') + BUILDINGS.join(''));
const darkness = picture(nightfall());
const cats = places('C');

const sprites = Object.fromEntries(Object.entries(SPRITES).map(([id, rows]) => {
  const canvas = Object.assign(document.createElement('canvas'), { width: rows.length, height: rows.length });
  const c = canvas.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((color, x) => {
    if (color === '.') return;
    c.fillStyle = COLORS[color];
    c.fillRect(x, y, 1, 1);
  }));
  return [id, canvas];
}));

const walking = (now) => now - walk.start < STEP_MS;
function position(now) {
  const p = Math.min(1, (now - walk.start) / STEP_MS);
  return [walk.fromX + (walk.x - walk.fromX) * p, walk.fromY + (walk.y - walk.fromY) * p];
}

function frame(now) {
  requestAnimationFrame(frame);
  if (!state) return;

  // 방향을 계속 누르고 있으면 한 칸이 끝날 때마다 이어서 걷는다.
  const want = held.at(-1);
  if (want && !walking(now)) {
    const [dx, dy] = DELTA[want];
    if (state.dir !== want || walkable(state.x + dx, state.y + dy)) perform(want);
  }

  const bob = calm.matches ? 0 : Math.floor(now / 500) % 2;
  ctx.drawImage(scenery, 0, 0);
  for (const [x, y] of cats) ctx.drawImage(sprites.cat, x * T, y * T - (calm.matches ? 0 : Math.floor(now / 800) % 2));
  for (const p of state.pots) ctx.drawImage(sprites.pot, p.x * T, p.y * T - bob);

  const [gx, gy] = position(now);
  const x = Math.round(gx * T);
  const y = Math.round(gy * T) - 3;
  const side = state.dir === 'left' || state.dir === 'right';
  const step = walking(now) ? 1 + (Math.floor(now / 110) % 2) : 0;
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.fillRect(x + 4, y + 14, 8, 2);
  ctx.save();
  ctx.translate(x + (state.dir === 'left' ? T : 0), y);
  if (state.dir === 'left') ctx.scale(-1, 1);
  ctx.drawImage(sprites[`${side ? 'side' : state.dir}${step}`], 0, 0);
  ctx.restore();
  ctx.fillStyle = '#ffd23f';
  [6, 4, 2].forEach((w, i) => ctx.fillRect(x + 8 - w / 2, y - 5 + i - bob, w, 1));
  if (isNight(new Date())) ctx.drawImage(darkness, 0, 0);

  const shown = calm.matches ? said : said.slice(0, Math.floor((now - saidAt) / 22) + 1);
  if ($('line').textContent !== shown) $('line').textContent = shown;
}

function resize() {
  const pad = matchMedia('(pointer: coarse)').matches ? 190 : 0;
  // innerWidth는 내용이 넘치면 휴대폰에서 함께 커지므로 쓰지 않는다.
  const px = Math.min(document.documentElement.clientWidth / 240, (document.documentElement.clientHeight - pad - 80) / 212);
  // 큰 화면에서는 정수 배율로 맞춰 도트를 또렷하게 한다.
  document.body.style.setProperty('--px', `${px >= 2 ? Math.min(5, Math.floor(px)) : Math.max(1, px)}px`);
}
addEventListener('resize', resize);
resize();
listen();
requestAnimationFrame(frame);
