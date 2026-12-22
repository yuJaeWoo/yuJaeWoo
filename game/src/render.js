// 게임 상태를 README에 들어갈 SVG 한 장으로 그린다.
import { readFileSync } from 'node:fs';
import { MAP, POTS } from './world.js';
import { BUILDINGS, DEFS, FIELD, GROUND, T, W, isNight, nightfall, rect, use } from './scene.js';
import { LABELS } from './content.js';

const HUD = 16;
const DIALOG = 50;
const H = HUD + FIELD + DIALOG;
const FONT = readFileSync(new URL('../assets/galmuri9-subset.woff2', import.meta.url)).toString('base64');

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const text = (x, y, s, extra = '') => `<text x="${x}" y="${y}"${extra}>${escape(s)}</text>`;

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

export function render(s, date = new Date()) {
  const night = isNight(date);

  // 아래쪽에 있는 것이 위쪽 것을 가리도록 y 순서로 그린다.
  const things = [
    ...BUILDINGS.map((svg) => ({ y: 2, svg })),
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
    + `<title>${escape(`yuJaeWoo village: ${s.message.join(' ')}`)}</title><style>${style}</style><defs>${DEFS}</defs>`
    + `<svg y="${HUD}" width="${W}" height="${FIELD}">${GROUND}${things.map((t) => t.svg).join('')}`
    + `${night ? nightfall() : ''}</svg>${hud(s)}${dialog(s)}</svg>`;
}
