// 게임 상태를 README에 들어갈 SVG 한 장으로 그린다.
import { readFileSync } from 'node:fs';
import { MAP, WIDTH, HEIGHT, POTS } from './world.js';
import { SPRITES, spriteRects } from './sprites.js';
import { LABELS } from './content.js';

const T = 16;
const HUD = 16;
const W = WIDTH * T;
const FIELD = HEIGHT * T;
const DIALOG = 50;
const H = HUD + FIELD + DIALOG;
const FONT = readFileSync(new URL('../assets/galmuri9-subset.woff2', import.meta.url)).toString('base64');

const rect = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra}/>`;
const use = (id, x, y, extra = '') => `<use href="#${id}" x="${x}" y="${y}"${extra}/>`;
const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const text = (x, y, s, extra = '') => `<text x="${x}" y="${y}"${extra}>${escape(s)}</text>`;

function ground() {
  let out = rect(0, 0, W, FIELD, '#79c267');
  MAP.forEach((row, y) => [...row].forEach((tile, x) => {
    const px = x * T;
    const py = y * T;
    const n = (x * 7 + y * 13) % 5;
    if (tile === ',') {
      out += rect(px, py, T, T, '#e6c98f') + rect(px + 3 + n, py + 4, 2, 1, '#cdab6c') + rect(px + 9, py + 11 - n, 2, 1, '#cdab6c');
    } else if (tile === '~') {
      out += rect(px, py, T, T, '#3d8fd6');
    } else {
      out += rect(px + 2 + n, py + 5, 1, 2, '#5da850') + rect(px + 4 + n, py + 4, 1, 3, '#5da850') + rect(px + 11 - n, py + 12, 2, 1, '#93d67f');
      if (n === 3) out += rect(px + 11, py + 4, 3, 1, '#fff') + rect(px + 12, py + 3, 1, 3, '#fff') + rect(px + 12, py + 4, 1, 1, '#ffd23f');
    }
  }));
  return out;
}

function pond() {
  const cells = [];
  MAP.forEach((row, y) => [...row].forEach((t, x) => t === '~' && cells.push([x, y])));
  const x0 = Math.min(...cells.map((c) => c[0])) * T;
  const y0 = Math.min(...cells.map((c) => c[1])) * T;
  const w = (Math.max(...cells.map((c) => c[0])) + 1) * T - x0;
  const h = (Math.max(...cells.map((c) => c[1])) + 1) * T - y0;
  const edge = '#d9b878';
  return rect(x0, y0, w, 2, edge) + rect(x0, y0 + h - 2, w, 2, edge) + rect(x0, y0, 2, h, edge) + rect(x0 + w - 2, y0, 2, h, edge)
    + `<g class="wave">${rect(x0 + 7, y0 + 8, 8, 1, '#a8dcff')}${rect(x0 + 27, y0 + 15, 10, 1, '#a8dcff')}${rect(x0 + 11, y0 + 23, 7, 1, '#a8dcff')}</g>`;
}

function building(x, y, roof, roofDark, icon) {
  const glass = '#a8dcff';
  const k = '#1f1a2e';
  let out = rect(1, 12, 46, 20, k) + rect(2, 13, 44, 18, '#f3e3c3') + rect(2, 28, 44, 3, '#b9a07a');
  // 계단식 지붕
  for (let i = 0; i < 4; i += 1) {
    out += rect(6 - i * 2, -5 + i * 5, 36 + i * 4, 5, k) + rect(7 - i * 2, -4 + i * 5, 34 + i * 4, 4, i % 2 ? roofDark : roof);
  }
  out += rect(0, 15, 48, 1, k);
  out += rect(19, 18, 10, 14, k) + rect(20, 19, 8, 13, '#7a4a2b') + rect(26, 25, 1, 2, '#ffd23f');
  for (const wx of [6, 34]) out += rect(wx, 19, 8, 8, k) + rect(wx + 1, 20, 6, 6, glass) + rect(wx + 4, 20, 1, 6, k);
  out += rect(18, 1, 12, 12, k) + rect(19, 2, 10, 10, '#4a3560') + use(icon, 20, 3);
  return `<g transform="translate(${x * T} ${y * T})">${out}</g>`;
}

// 밤에는 어두운 막을 덮은 뒤 창문 불빛을 그 위에 그린다.
function nightfall() {
  let out = rect(0, 0, W, FIELD, '#131a4a', ' opacity=".42"');
  for (const x of [1, 6, 11]) {
    for (const wx of [6, 34]) {
      const px = x * T + wx;
      out += rect(px - 2, T + 17, 12, 12, '#ffd23f', ' opacity=".2"')
        + rect(px + 1, T + 20, 3, 6, '#ffe27a') + rect(px + 5, T + 20, 2, 6, '#ffe27a');
    }
  }
  return out;
}

function player(s) {
  const side = s.dir === 'left' || s.dir === 'right';
  const name = side ? 'side' : s.dir;
  const flip = s.dir === 'left' ? ` transform="translate(16 0) scale(-1 1)"` : '';
  const moved = s.from.x !== s.x || s.from.y !== s.y;
  const frames = moved
    ? `<g class="walk1">${use(`${name}1`, 0, 0)}</g><g class="walk2">${use(`${name}2`, 0, 0)}</g><g class="stand">${use(`${name}0`, 0, 0)}</g>`
    : `<g>${use(`${name}0`, 0, 0)}</g>`;
  return `<g transform="translate(${s.x * T} ${s.y * T - 3})"><g class="${moved ? 'move' : ''}">`
    + `${rect(4, 14, 8, 2, '#000', ' opacity=".25"')}<g${flip}>${frames}</g>`
    + '<g class="cursor"><path d="M5-5h6v1h-1v1h-1v1h-2v-1h-1v-1h-1z" fill="#ffd23f"/></g></g></g>';
}

function hud(s) {
  const n = (v) => v.toLocaleString('en-US');
  return rect(0, 0, W, HUD, '#1f1a2e') + rect(0, HUD - 1, W, 1, '#0a66c2')
    + text(6, 11, `${LABELS.steps} ${n(s.steps)}`)
    + text(W / 2, 11, `${LABELS.pots} ${POTS - s.pots.length}/${POTS}`, ' text-anchor="middle" class="gold"')
    + text(W - 6, 11, `${LABELS.clears} ${n(s.clears)}`, ' text-anchor="end"');
}

function dialog(s) {
  const y = HUD + FIELD;
  const lines = s.message.slice(0, 3).map((line, i) => text(12, y + 16 + i * 13, line, ` class="line" style="animation-delay:${0.15 + i * 0.2}s"`)).join('');
  const page = s.talk?.pages > 1 ? text(W - 10, y + 42, `${s.talk.page + 1}/${s.talk.pages}`, ' text-anchor="end" class="gold"') : '';
  return rect(0, y, W, DIALOG, '#1f1a2e') + rect(3, y + 3, W - 6, DIALOG - 6, '#fff') + rect(4, y + 4, W - 8, DIALOG - 8, '#1f1a2e')
    + rect(5, y + 5, W - 10, DIALOG - 10, '#16213e') + lines + page;
}

export function isNight(date) {
  const hour = (date.getUTCHours() + 9) % 24; // 한국 시간
  return hour >= 19 || hour < 6;
}

const GROUND = ground() + pond();

// 움직이지 않는 배경 전체. 실시간 GIF(live.js)가 픽셀로 바꿔 쓴다.
export function scenery(night) {
  let out = GROUND;
  MAP.forEach((row, y) => [...row].forEach((tile, x) => {
    const id = { T: 'tree', M: 'mailbox', C: 'cat' }[tile];
    if (id) out += use(id, x * T, y * T);
  }));
  // 지붕이 맨 윗줄 나무를 가리도록 건물을 나중에 그린다.
  out += building(1, 1, '#d9534f', '#b03a3a', 'anvil') + building(6, 1, '#4d7fd6', '#345fae', 'book') + building(11, 1, '#9b6bd3', '#7a4bb0', 'brush');
  return out + (night ? nightfall() : '');
}

export function render(s, date = new Date()) {
  const night = isNight(date);
  const defs = Object.entries(SPRITES).map(([id, rows]) => `<g id="${id}">${spriteRects(rows)}</g>`).join('');

  // 아래쪽에 있는 것이 위쪽 것을 가리도록 y 순서로 그린다.
  const things = [
    { y: 2, svg: building(1, 1, '#d9534f', '#b03a3a', 'anvil') },
    { y: 2, svg: building(6, 1, '#4d7fd6', '#345fae', 'book') },
    { y: 2, svg: building(11, 1, '#9b6bd3', '#7a4bb0', 'brush') },
    ...s.pots.map((p) => ({ y: p.y, svg: `<g class="pot">${use('pot', p.x * T, p.y * T)}</g>` })),
    { y: s.y, svg: player(s) },
  ];
  MAP.forEach((row, y) => [...row].forEach((tile, x) => {
    const id = { T: 'tree', M: 'mailbox', C: 'cat' }[tile];
    if (id) things.push({ y, svg: `<g${id === 'cat' ? ' class="cat"' : ''}>${use(id, x * T, y * T)}</g>` });
  }));
  things.sort((a, b) => a.y - b.y);

  const dx = (s.from.x - s.x) * T;
  const dy = (s.from.y - s.y) * T;
  const style = `@font-face{font-family:G9;src:url(data:font/woff2;base64,${FONT}) format("woff2")}`
    + 'text{font:10px G9,monospace;fill:#fff;white-space:pre}.gold{fill:#ffd23f}'
    + `@keyframes move{from{transform:translate(${dx}px,${dy}px)}}`
    + '@keyframes a{0%,49%{opacity:1}50%,to{opacity:0}}@keyframes b{0%,49%{opacity:0}50%,to{opacity:1}}'
    + '@keyframes show{from{opacity:0}}@keyframes hide{to{opacity:0}}@keyframes bob{50%{transform:translateY(-1px)}}@keyframes wave{50%{transform:translateX(4px)}}'
    + '.move{animation:move .8s .3s linear backwards}'
    + '.walk1,.walk2{opacity:0}.walk1{animation:a .4s .3s 2}.walk2{animation:b .4s .3s 2}.stand{animation:gone .8s .3s}@keyframes gone{from,to{opacity:0}}'
    + '.line{animation:show .1s backwards}.cursor,.pot,.cat{animation:bob 1s steps(1) infinite}.cat{animation-duration:1.6s}.wave{animation:wave 2.4s steps(4) infinite}'
    + '@media(prefers-reduced-motion:reduce){*{animation:none!important}}';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 3}" height="${H * 3}" shape-rendering="crispEdges" role="img">`
    + `<title>${escape(`yuJaeWoo village: ${s.message.join(' ')}`)}</title><style>${style}</style><defs>${defs}</defs>`
    + `<svg y="${HUD}" width="${W}" height="${FIELD}">${GROUND}${things.map((t) => t.svg).join('')}`
    + `${night ? nightfall() : ''}</svg>${hud(s)}${dialog(s)}</svg>`;
}
