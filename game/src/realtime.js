// 실시간 게임 페이지용 통신. 이동은 POST /act, 모두의 화면 갱신은 GET /events(SSE).
import { ACTIONS, act } from './world.js';

const MAX_VIEWERS = 100;
const MAX_BATCH = 8;
const PER_SECOND = 10;
const BURST = 24;

export function createRealtime(store) {
  const viewers = new Set();
  const buckets = new Map();
  let rev = 0;

  const snapshot = () => ({ rev, viewers: viewers.size, state: store.get() });
  const broadcast = () => {
    const data = `data: ${JSON.stringify(snapshot())}\n\n`;
    for (const res of viewers) res.write(data);
  };
  store.subscribe(() => {
    rev += 1;
    broadcast();
  });

  const heartbeat = setInterval(() => {
    for (const res of viewers) res.write(':\n\n');
  }, 25000);
  heartbeat.unref();

  function allow(ip, amount) {
    const now = Date.now();
    if (buckets.size > 5000) buckets.clear();
    const bucket = buckets.get(ip) ?? { tokens: BURST, at: now };
    bucket.tokens = Math.min(BURST, bucket.tokens + ((now - bucket.at) / 1000) * PER_SECOND);
    bucket.at = now;
    buckets.set(ip, bucket);
    if (bucket.tokens < amount) return false;
    bucket.tokens -= amount;
    return true;
  }

  return {
    connect(res) {
      if (viewers.size >= MAX_VIEWERS) {
        res.writeHead(503, { 'Cache-Control': 'no-store' });
        return res.end();
      }
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
      viewers.add(res);
      res.on('close', () => {
        viewers.delete(res);
        broadcast();
      });
      return broadcast();
    },

    act(req, res, ip) {
      const reply = (status, body) => {
        res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify(body));
      };
      // JSON만 받으면 다른 사이트의 페이지가 몰래 보내는 요청을 브라우저가 막아 준다.
      if (!req.headers['content-type']?.startsWith('application/json')) return reply(415, { error: 'json only' });
      let body = '';
      let tooLarge = false;
      req.setEncoding('utf8');
      req.on('data', (chunk) => {
        if (body.length + chunk.length > 1000) tooLarge = true;
        else body += chunk;
      });
      return req.on('end', () => {
        if (tooLarge) return reply(413, { error: 'too large' });
        let actions;
        try {
          actions = JSON.parse(body);
        } catch {
          return reply(400, { error: 'bad json' });
        }
        if (!Array.isArray(actions) || !actions.length || actions.length > MAX_BATCH || !actions.every((a) => ACTIONS.includes(a))) {
          return reply(400, { error: 'bad actions' });
        }
        if (!allow(ip, actions.length)) return reply(429, snapshot());
        store.set(actions.reduce((state, action) => act(state, action), store.get()));
        return reply(200, snapshot());
      });
    },

    close() {
      clearInterval(heartbeat);
      for (const res of viewers) res.end();
    },
  };
}
