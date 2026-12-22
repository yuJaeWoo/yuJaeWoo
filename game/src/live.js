// 실험: 끝나지 않는 GIF로 게임 화면을 실시간 전송한다.
import { readFileSync } from 'node:fs';
import { WIDTH, HEIGHT, POTS } from './world.js';
import { COLORS, SPRITES } from './sprites.js';
import { isNight, scenery } from './render.js';
import { LABELS } from './content.js';
import { gifFrame, gifHeader } from './gif.js';

const T = 16;
const HUD = 16;
const W = WIDTH * T;
const FIELD = HEIGHT * T;
const H = HUD + FIELD + 50;
const SCALE = 3;
const HEARTBEAT_MS = 2000;
const MAX_VIEWERS = 40;
const MAX_AGE_MS = 10 * 60 * 1000;
const GLYPHS = JSON.parse(readFileSync(new URL('../assets/galmuri9-bitmap.json', import.meta.url), 'utf8'));

const hex = (s) => parseInt(s.length === 4 ? s.slice(1).replace(/./g, '$&$&') : s.slice(1), 16);
const mix = (a, b, t) => [16, 8, 0].reduce((sum, bit) => {
  const from = (a >> bit) & 255;
  return sum | (Math.round(from + (((b >> bit) & 255) - from) * t) << bit);
}, 0);

const NIGHT = hex('#131a4a');
const shade = (rgb, night) => (night ? mix(rgb, NIGHT, 0.42) : rgb);

function fill(buf, x, y, w, h, rgb, alpha = 1) {
  for (let py = Math.max(0, y); py < Math.min(H, y + h); py += 1) {
    for (let px = Math.max(0, x); px < Math.min(W, x + w); px += 1) {
      const i = py * W + px;
      buf[i] = alpha === 1 ? rgb : mix(buf[i], rgb, alpha);
    }
  }
}

function sprite(buf, rows, x, y, { flip = false, night = false } = {}) {
  rows.forEach((row, dy) => [...row].forEach((c, dx) => {
    if (c !== '.') fill(buf, x + (flip ? 15 - dx : dx), y + dy, 1, 1, shade(hex(COLORS[c]), night));
  }));
}

function text(buf, x, y, string, rgb, align = 0) {
  const glyphs = [...string].map((c) => GLYPHS[c] ?? GLYPHS['?']);
  let cursor = Math.round(x - align * glyphs.reduce((sum, g) => sum + g[0], 0));
  for (const [advance, left, top, width, rows] of glyphs) {
    rows.forEach((row, dy) => {
      const value = parseInt(row, 16);
      for (let dx = 0; dx < width; dx += 1) {
        if ((value >> (row.length * 4 - 1 - dx)) & 1) fill(buf, cursor + left + dx, y - top + dy, 1, 1, rgb);
      }
    });
    cursor += advance;
  }
}

// render.js가 만드는 배경은 rect/use/translate뿐이라 이 정도로 충분하다.
function rasterize(svg) {
  const buf = new Uint32Array(W * H);
  const offsets = [[0, HUD]];
  for (const [tag] of svg.matchAll(/<[^>]+>/g)) {
    const attr = (name) => new RegExp(` ${name}="([^"]*)"`).exec(tag)?.[1];
    const [ox, oy] = offsets.at(-1);
    if (tag.startsWith('<g')) {
      const [tx, ty] = /translate\((\S+) (\S+)\)/.exec(tag)?.slice(1).map(Number) ?? [0, 0];
      offsets.push([ox + tx, oy + ty]);
    } else if (tag === '</g>') {
      offsets.pop();
    } else if (tag.startsWith('<rect')) {
      fill(buf, ox + Number(attr('x')), oy + Number(attr('y')), Number(attr('width')), Number(attr('height')), hex(attr('fill')), Number(attr('opacity') ?? 1));
    } else if (tag.startsWith('<use')) {
      sprite(buf, SPRITES[attr('href').slice(1)], ox + Number(attr('x')), oy + Number(attr('y')));
    }
  }
  return buf;
}

const backgrounds = [false, true].map((night) => rasterize(scenery(night)));
const [DARK, NAVY, BLUE, WHITE, GOLD] = ['#1f1a2e', '#16213e', '#0a66c2', '#ffffff', '#ffd23f'].map(hex);

const palette = [...new Set([
  0, DARK, NAVY, BLUE, WHITE, GOLD, ...backgrounds[0], ...backgrounds[1],
  ...Object.values(COLORS).flatMap((c) => [hex(c), shade(hex(c), true)]),
])];
const CLEAR = palette.length;
if (CLEAR > 255) throw new Error(`GIF 색상이 너무 많습니다: ${CLEAR}`);
const indexOf = new Map(palette.map((rgb, i) => [rgb, i]));

// progress: 0이면 출발한 칸, 1이면 도착한 칸
function draw(s, night, progress = 1) {
  const buf = backgrounds[Number(night)].slice();
  for (const p of s.pots) sprite(buf, SPRITES.pot, p.x * T, HUD + p.y * T, { night });

  const side = s.dir === 'left' || s.dir === 'right';
  const frame = progress === 1 ? 0 : 1 + (Math.round(progress * 4) % 2);
  const x = Math.round((s.from.x + (s.x - s.from.x) * progress) * T);
  const y = Math.round((s.from.y + (s.y - s.from.y) * progress) * T) + HUD - 3;
  sprite(buf, SPRITES[`${side ? 'side' : s.dir}${frame}`], x, y, { flip: s.dir === 'left', night });
  [6, 4, 2].forEach((w, i) => fill(buf, x + 8 - w / 2, y - 5 + i, w, 1, GOLD));

  fill(buf, 0, 0, W, HUD, DARK);
  fill(buf, 0, HUD - 1, W, 1, BLUE);
  const n = (v) => v.toLocaleString('en-US');
  text(buf, 6, 11, `${LABELS.steps} ${n(s.steps)}`, WHITE);
  text(buf, W / 2, 11, `${LABELS.pots} ${POTS - s.pots.length}/${POTS}`, GOLD, 0.5);
  text(buf, W - 6, 11, `${LABELS.clears} ${n(s.clears)}`, WHITE, 1);

  const top = HUD + FIELD;
  fill(buf, 0, top, W, 50, DARK);
  fill(buf, 3, top + 3, W - 6, 44, WHITE);
  fill(buf, 4, top + 4, W - 8, 42, DARK);
  fill(buf, 5, top + 5, W - 10, 40, NAVY);
  s.message.slice(0, 3).forEach((line, i) => text(buf, 12, top + 16 + i * 13, line, WHITE));
  if (s.talk?.pages > 1) text(buf, W - 10, top + 42, `${s.talk.page + 1}/${s.talk.pages}`, GOLD, 1);
  return Uint8Array.from(buf, (rgb) => indexOf.get(rgb));
}

// 바뀐 영역만 잘라 확대해서 보낸다. before가 없으면 전체 화면.
function encode(before, after, delay) {
  let [x0, y0, x1, y1] = before ? [W, H, -1, -1] : [0, 0, W - 1, H - 1];
  if (before) {
    after.forEach((value, i) => {
      if (value === before[i]) return;
      const x = i % W;
      const y = (i - x) / W;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    });
    if (x1 < 0) return null;
  }
  const width = (x1 - x0 + 1) * SCALE;
  const height = (y1 - y0 + 1) * SCALE;
  const pixels = new Uint8Array(width * height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y0 + Math.floor(y / SCALE)) * W + x0 + Math.floor(x / SCALE);
      pixels[y * width + x] = before && after[i] === before[i] ? CLEAR : after[i];
    }
  }
  return gifFrame({ x: x0 * SCALE, y: y0 * SCALE, width, height, pixels, delay, transparent: before ? CLEAR : undefined });
}

const HEADER = gifHeader(W * SCALE, H * SCALE, palette);
// 화면은 그대로인 1픽셀 프레임. 연결을 유지하고, 브라우저가 직전 프레임을 바로 그리게 한다.
const TICK = gifFrame({ x: 0, y: 0, width: 1, height: 1, pixels: Uint8Array.of(CLEAR), delay: 4, transparent: CLEAR });
const TRAILER = Buffer.from([0x3b]);

export function createLive(store) {
  const viewers = new Set();
  let shown = draw(store.get(), isNight(new Date()));
  const send = (chunk) => {
    for (const viewer of viewers) viewer.write(chunk);
  };

  store.subscribe((s) => {
    const night = isNight(new Date());
    const moved = s.x !== s.from.x || s.y !== s.from.y;
    const frames = [];
    for (const progress of moved ? [0.25, 0.5, 0.75, 1] : [1]) {
      const next = draw(s, night, progress);
      const frame = encode(shown, next, 6);
      if (frame) frames.push(frame);
      shown = next;
    }
    send(Buffer.concat([...frames, TICK]));
  });

  const heartbeat = setInterval(() => send(TICK), HEARTBEAT_MS);
  heartbeat.unref();

  return {
    connect(req, res) {
      if (viewers.size >= MAX_VIEWERS) {
        res.writeHead(503, { 'Cache-Control': 'no-store' });
        return res.end();
      }
      const started = Date.now();
      let bytes = 0;
      const viewer = {
        write(chunk) {
          // 받지 못하고 쌓이기만 하는 연결은 메모리를 위해 끊는다.
          if (res.writableLength > 1_000_000) return res.destroy();
          bytes += chunk.length;
          return res.write(chunk);
        },
        end: () => res.end(TRAILER),
      };
      res.writeHead(200, {
        'Content-Type': 'image/gif',
        'Cache-Control': 'no-cache, no-store, no-transform, must-revalidate, max-age=0',
        Expires: '0',
        'X-Accel-Buffering': 'no',
        'X-Content-Type-Options': 'nosniff',
      });
      viewer.write(Buffer.concat([HEADER, encode(null, shown, 4), TICK]));
      viewers.add(viewer);
      const timer = setTimeout(viewer.end, MAX_AGE_MS);
      timer.unref();
      const via = /camo/i.test(req.headers['user-agent'] ?? '') ? 'github-camo' : 'direct';
      console.log(`live 연결 (${via}), 현재 ${viewers.size}명`);
      return res.on('close', () => {
        clearTimeout(timer);
        viewers.delete(viewer);
        console.log(`live 종료 (${via}), ${((Date.now() - started) / 1000).toFixed(1)}초, ${bytes}바이트`);
      });
    },
    close() {
      clearInterval(heartbeat);
      for (const viewer of viewers) viewer.end();
    },
  };
}
