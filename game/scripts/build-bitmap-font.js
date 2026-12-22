// Galmuri9.bdf 에서 게임에 쓰는 글자만 골라 실시간 GIF용 비트맵 폰트를 만든다.
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const wanted = new Set(readFileSync(new URL('assets/font-chars.txt', root), 'utf8'));
for (let c = 32; c < 127; c += 1) wanted.add(String.fromCharCode(c));
const glyphs = {};
for (const block of readFileSync(process.argv[2], 'utf8').split('STARTCHAR').slice(1)) {
  const char = String.fromCodePoint(Math.max(0, Number(/ENCODING (-?\d+)/.exec(block)[1])));
  if (!wanted.has(char)) continue;
  const [w, h, x, y] = /BBX (.+)/.exec(block)[1].trim().split(/\s+/).map(Number);
  const rows = /BITMAP\s+([\s\S]*?)ENDCHAR/.exec(block)[1].trim().split(/\s+/).filter(Boolean);
  // [다음 글자까지 폭, x 위치, 기준선에서 위쪽 끝까지 높이, 너비, 줄별 16진수]
  glyphs[char] = [Number(/DWIDTH (\d+)/.exec(block)[1]), x, y + h, w, rows];
}
const missing = [...wanted].filter((c) => !glyphs[c]);
if (missing.length) throw new Error(`폰트에 없는 글자: ${missing.join('')}`);
writeFileSync(new URL('assets/galmuri9-bitmap.json', root), `${JSON.stringify(glyphs)}\n`);
