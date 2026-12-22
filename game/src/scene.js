// 마을 배경 그림. 서버(render.js)와 브라우저(play.js)가 함께 쓴다.
import { MAP, WIDTH, HEIGHT } from './world.js';
import { SPRITES, spriteRects } from './sprites.js';

export const T = 16;
export const W = WIDTH * T;
export const FIELD = HEIGHT * T;

export const rect = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra}/>`;
export const use = (id, x, y, extra = '') => `<use href="#${id}" x="${x}" y="${y}"${extra}/>`;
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
export function nightfall() {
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

export function isNight(date) {
  const hour = (date.getUTCHours() + 9) % 24; // 한국 시간
  return hour >= 19 || hour < 6;
}

export const GROUND = ground() + pond();
export const DEFS = Object.entries(SPRITES).map(([id, rows]) => `<g id="${id}">${spriteRects(rows)}</g>`).join('');
export const BUILDINGS = [
  building(1, 1, '#d9534f', '#b03a3a', 'anvil'),
  building(6, 1, '#4d7fd6', '#345fae', 'book'),
  building(11, 1, '#9b6bd3', '#7a4bb0', 'brush'),
];
