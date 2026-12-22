// 문자 하나가 픽셀 하나인 도트 그림. '.'은 투명.
export const COLORS = {
  k: '#1f1a2e', h: '#6b3e26', s: '#f6c9a0', b: '#0a66c2', c: '#4d9be6', p: '#3a3f5c', w: '#ffffff',
  r: '#e4405f', y: '#ffd23f', g: '#2f7d4a', G: '#4caf62', l: '#8fdc7a', t: '#7a4a2b',
  o: '#e8923a', O: '#b8622a', m: '#c9d1d9', M: '#8b949e',
};

const HEAD_DOWN = [
  '................',
  '.....kkkkkk.....',
  '....khhhhhhk....',
  '...khhhhhhhhk...',
  '...khhhhhhhhk...',
  '...khsssssshk...',
  '...kssksskssk...',
  '....kssssssk....',
];
const HEAD_UP = [
  ...HEAD_DOWN.slice(0, 5),
  '...khhhhhhhhk...',
  '...khhhhhhhhk...',
  '....khhhhhhk....',
];
const HEAD_SIDE = [
  ...HEAD_DOWN.slice(0, 5),
  '...khhhsssssk...',
  '...khhssskssk...',
  '....khsssssk....',
];
const BODY = [
  '...kkbbbbbbkk...',
  '..ksbbbccbbbsk..',
  '..ksbbbccbbbsk..',
  '...kkbbbbbbkk...',
];
const BODY_SIDE = [
  '....kbbbbbbk....',
  '....kbbssbbk....',
  '....kbbssbbk....',
  '....kbbbbbbk....',
];
const STAND = ['....kppppppk....', '....kppkkppk....', '....kkkkkkkk....', '................'];
const STEP_A = ['....kppppppk....', '....kppkkkkk....', '....kkkk........', '................'];
const STEP_B = ['....kppppppk....', '....kkkkkppk....', '........kkkk....', '................'];
const SIDE_STEP = ['....kppppppk....', '...kppkkkppk....', '...kkk...kkkk...', '................'];

export const SPRITES = {
  down0: [...HEAD_DOWN, ...BODY, ...STAND],
  down1: [...HEAD_DOWN, ...BODY, ...STEP_A],
  down2: [...HEAD_DOWN, ...BODY, ...STEP_B],
  up0: [...HEAD_UP, ...BODY, ...STAND],
  up1: [...HEAD_UP, ...BODY, ...STEP_A],
  up2: [...HEAD_UP, ...BODY, ...STEP_B],
  side0: [...HEAD_SIDE, ...BODY_SIDE, ...STAND],
  side1: [...HEAD_SIDE, ...BODY_SIDE, ...SIDE_STEP],
  side2: [...HEAD_SIDE, ...BODY_SIDE, ...STAND],
  tree: [
    '.....kkkkkk.....',
    '...kkGGGGGGkk...',
    '..kGGlllGGGGGk..',
    '.kGGllllGGGGGGk.',
    '.kGllGGGGGGlGGk.',
    'kGGlGGGGGGGGGGgk',
    'kGGGGGGGlGGGGggk',
    'kGGGGGGGGGGGgggk',
    'kgGGGlGGGGGggggk',
    '.kgGGGGGGGggggk.',
    '.kggggGGgggggk..',
    '..kkggggggggkk..',
    '....kkkttkkk....',
    '......kttk......',
    '.....kttttk.....',
    '.....kkkkkk.....',
  ].map((row) => row.padEnd(16, '.')),
  pot: [
    '................',
    '................',
    '................',
    '.......rr.......',
    '......rrrr......',
    '.....kkkkkk.....',
    '....krrwrrrk....',
    '....kkkkkkkk....',
    '....kmmmmmMk....',
    '....kmrrrmMk....',
    '....kmrrrmMk....',
    '....kmmrmmMk....',
    '....kmmmmmMk....',
    '.....kkkkkk.....',
    '................',
    '................',
  ],
  mailbox: [
    '................',
    '....kkkkkkkk....',
    '...krrrrrrrrk...',
    '..krrwwwwwwrrk..',
    '..krrrrrrrrrrk..',
    '..krkkkkkkkkrk..',
    '..krrrrrrrrrrk..',
    '..krrwwwwwwrrk..',
    '..krrwrwwrwrrk..',
    '..krrwwrrwwrrk..',
    '..krrrrrrrrrrk..',
    '..kkkkkkkkkkkk..',
    '......kttk......',
    '......kttk......',
    '......kttk......',
    '.....kkkkkk.....',
  ],
  cat: [
    '................',
    '................',
    '...k......k.....',
    '..kok....kok....',
    '..kookkkkook....',
    '..koooooooook...',
    '..kokooookook...',
    '..koookkoooook..',
    '..kowwwwwwook...',
    '...kkoooookk.k..',
    '...koooOooook.k.',
    '...koOooooOok.k.',
    '...koooooooookk.',
    '...kowkoowkokk..',
    '...kkkkkkkkk....',
    '................',
  ],
  // 간판 아이콘 (8x8)
  anvil: ['........', 'mmmmmmm.', '.mmmmmmm', '...MM...', '...MM...', '..MMMM..', '.MMMMMM.', '........'],
  book: ['........', 'wwwkwwww', 'wMwkwMMw', 'wwwkwwww', 'wMwkwMMw', 'wwwkwwww', 'kkkkkkkk', '........'],
  brush: ['......rr', '.....rrr', '....mmr.', '...ymm..', '..yyy...', '.yyy....', 'yyy.....', 'yy......'],
};

export function spriteRects(rows) {
  let out = '';
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const c = row[x];
      let end = x + 1;
      while (row[end] === c) end += 1;
      if (c !== '.') out += `<rect x="${x}" y="${y}" width="${end - x}" height="1" fill="${COLORS[c]}"/>`;
      x = end;
    }
  });
  return out;
}
