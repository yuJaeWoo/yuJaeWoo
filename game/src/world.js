// 마을 지도와 게임 규칙. 렌더링이나 HTTP와는 무관한 순수 로직이다.
import { TEXT, PAGES } from './content.js';

// T 나무, ~ 연못, S 대장간, L 도서관, P 공방, M 우체통, C 고양이, . 풀, , 길
export const MAP = [
  'TTTTTTTTTTTTTTT',
  '.SSS..LLL..PPP.',
  '.SSS..LLL..PPP.',
  '..,....,....,..',
  '..,,,,,,,,,,,..',
  'T......,...C..T',
  '.M.~~~.,.......',
  '...~~~.,..T....',
  'T......,......T',
];
export const WIDTH = MAP[0].length;
export const HEIGHT = MAP.length;
export const POTS = 5;
const START = { x: 7, y: 5 };

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const ACTIONS = [...Object.keys(DIRS), 'a'];
const THINGS = { S: 'smithy', L: 'library', P: 'studio', M: 'mailbox', C: 'cat', T: 'tree', '~': 'pond' };

const tileAt = (x, y) => MAP[y]?.[x];
export const walkable = (x, y) => ['.', ','].includes(tileAt(x, y));

export function reachable() {
  const seen = new Set([`${START.x},${START.y}`]);
  const queue = [START];
  for (const { x, y } of queue) {
    for (const [dx, dy] of Object.values(DIRS)) {
      const next = { x: x + dx, y: y + dy };
      const key = `${next.x},${next.y}`;
      if (walkable(next.x, next.y) && !seen.has(key)) {
        seen.add(key);
        queue.push(next);
      }
    }
  }
  return queue;
}

function scatterPots(player, random) {
  const free = reachable().filter((t) => t.x !== player.x || t.y !== player.y);
  const pots = [];
  while (pots.length < POTS) {
    pots.push(free.splice(Math.floor(random() * free.length), 1)[0]);
  }
  return pots;
}

export function newGame(random = Math.random) {
  return {
    ...START, from: { ...START }, dir: 'down',
    steps: 0, clears: 0, pots: scatterPots(START, random),
    talk: null, message: TEXT.welcome,
  };
}

// 저장 파일이 손상됐거나 지도가 바뀌어 맞지 않으면 false.
export function isValid(s) {
  return Boolean(s) && walkable(s.x, s.y) && walkable(s.from?.x, s.from?.y) && s.dir in DIRS
    && Number.isSafeInteger(s.steps) && Number.isSafeInteger(s.clears)
    && Array.isArray(s.pots) && s.pots.length > 0 && s.pots.length <= POTS
    && s.pots.every((p) => walkable(p?.x, p?.y))
    && Array.isArray(s.message) && s.message.every((l) => typeof l === 'string');
}

export function act(state, action, random = Math.random) {
  const s = { ...state, from: { x: state.x, y: state.y } };
  if (action === 'a') return interact(s);

  const [dx, dy] = DIRS[action];
  s.dir = action;
  s.talk = null;
  const x = s.x + dx;
  const y = s.y + dy;
  if (!walkable(x, y)) {
    s.message = TEXT.near[THINGS[tileAt(x, y)]] ?? TEXT.blocked;
    return s;
  }
  Object.assign(s, { x, y, steps: s.steps + 1, message: TEXT.walk });

  const left = s.pots.filter((p) => p.x !== x || p.y !== y);
  if (left.length < s.pots.length) {
    s.pots = left;
    s.message = TEXT.pot(POTS - left.length, POTS);
    if (left.length === 0) {
      s.clears += 1;
      s.pots = scatterPots(s, random);
      s.message = TEXT.clear(s.clears);
    }
    return s;
  }
  const near = TEXT.near[THINGS[tileAt(x + dx, y + dy)]];
  if (near) s.message = near;
  return s;
}

function interact(s) {
  const [dx, dy] = DIRS[s.dir];
  const thing = THINGS[tileAt(s.x + dx, s.y + dy)];
  const pages = PAGES[thing];
  if (!pages) {
    s.talk = null;
    s.message = TEXT[thing] ?? TEXT.nothing;
    return s;
  }
  const page = s.talk?.thing === thing ? (s.talk.page + 1) % pages.length : 0;
  s.talk = { thing, page, pages: pages.length };
  s.message = pages[page];
  return s;
}
