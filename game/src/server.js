import { createServer } from 'node:http';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ACTIONS, act, isValid, newGame } from './world.js';
import { render } from './render.js';
import { createRealtime } from './realtime.js';

// 실시간 게임 페이지가 쓰는 파일. 여기 적힌 것만 공개한다.
const file = (path, type) => [readFileSync(new URL(path, import.meta.url)), type];
const FILES = new Map([
  ['/play', file('./play.html', 'text/html; charset=utf-8')],
  ['/font.woff2', file('../assets/galmuri9-subset.woff2', 'font/woff2')],
  ...['play', 'world', 'content', 'sprites', 'scene'].map((name) => [`/js/${name}.js`, file(`./${name}.js`, 'text/javascript; charset=utf-8')]),
]);
const CSP = "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|curl|wget|python-requests/i;

export function createStore(file) {
  let state;
  try {
    state = JSON.parse(readFileSync(file, 'utf8'));
    if (!isValid(state)) throw new Error('invalid save');
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error(`저장 파일을 읽지 못해 새 게임을 시작합니다: ${error.message}`);
      try { renameSync(file, `${file}.broken`); } catch { /* 백업 실패는 무시 */ }
    }
    state = newGame();
  }
  mkdirSync(dirname(file), { recursive: true });
  const listeners = new Set();
  return {
    get: () => state,
    subscribe: (listener) => listeners.add(listener),
    set(next) {
      state = next;
      for (const listener of listeners) listener();
      // 쓰는 도중 꺼져도 저장이 깨지지 않도록 임시 파일을 만든 뒤 바꿔치기한다.
      try {
        writeFileSync(`${file}.tmp`, JSON.stringify(state));
        renameSync(`${file}.tmp`, file);
      } catch (error) {
        console.error(`저장 실패: ${error.message}`);
      }
    },
  };
}

export function createApp({ store, profileUrl, cooldownMs = 300 }) {
  const lastMove = new Map();
  const realtime = createRealtime(store);

  const tooFast = (ip) => {
    const now = Date.now();
    if (now - (lastMove.get(ip) ?? 0) < cooldownMs) return true;
    if (lastMove.size > 5000) lastMove.clear();
    lastMove.set(ip, now);
    return false;
  };

  const clientIp = (req) => (
    // 프록시가 마지막에 붙인 주소만 믿는다. 앞쪽 값은 방문자가 꾸밀 수 있다.
    req.headers['x-forwarded-for']?.split(',').at(-1).trim() || req.socket.remoteAddress
  );

  const server = createServer((req, res) => {
    const send = (status, headers = {}, body = '') => {
      // GitHub 이미지 프록시(camo)와 브라우저가 이전 화면을 보관하지 않게 한다.
      res.writeHead(status, { 'Cache-Control': 'no-cache, no-store, must-revalidate, max-age=0', Expires: '0', ...headers });
      res.end(req.method === 'HEAD' ? undefined : body);
    };
    const path = req.url.split('?')[0];
    if (path === '/act' && req.method === 'POST') return realtime.act(req, res, clientIp(req));
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, { Allow: 'GET, HEAD' });

    if (path === '/events' && req.method === 'GET') return realtime.connect(res);
    if (FILES.has(path)) {
      const [body, type] = FILES.get(path);
      return send(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': CSP }, body);
    }
    if (path === '/screen.svg') {
      return send(200, { 'Content-Type': 'image/svg+xml; charset=utf-8', 'X-Content-Type-Options': 'nosniff' }, render(store.get()));
    }
    if (path === '/healthz') return send(200, { 'Content-Type': 'text/plain' }, 'ok');
    if (path === '/robots.txt') return send(200, { 'Content-Type': 'text/plain' }, 'User-agent: *\nDisallow: /go/\n');

    const action = path.startsWith('/go/') ? path.slice(4) : null;
    if (ACTIONS.includes(action)) {
      const ip = clientIp(req);
      const prefetch = /prefetch/i.test(req.headers['sec-purpose'] ?? req.headers.purpose ?? '');
      const human = req.method === 'GET' && !prefetch && !BOT.test(req.headers['user-agent'] ?? '');
      if (human && !tooFast(ip)) store.set(act(store.get(), action));
      return send(302, { Location: profileUrl });
    }
    if (path === '/') return send(302, { Location: profileUrl });
    return send(404, { 'Content-Type': 'text/plain' }, 'not found');
  });
  server.stopRealtime = realtime.close;
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 3000);
  const store = createStore(resolve(process.env.SAVE_FILE ?? 'data/save.json'));
  const app = createApp({ store, profileUrl: process.env.PROFILE_URL ?? 'https://github.com/yuJaeWoo#play' });
  app.listen(port, () => console.log(`listening on :${port}`));
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
      app.stopRealtime(); // 열려 있는 실시간 연결이 종료를 막지 않게 먼저 끊는다.
      app.close(() => process.exit(0));
    });
  }
}
