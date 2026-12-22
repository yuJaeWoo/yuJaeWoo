// 게임 안에 나오는 모든 문구. 한글을 추가/수정하면 scripts/build-font.sh 를 다시 실행해야 한다.
// 대화창은 한 페이지에 최대 3줄, 한 줄에 한글 약 21자.
export const TEXT = {
  welcome: ['yuJaeWoo의 마을에 온 걸 환영해!', '흩어진 물감 5개를 모아줘.', '건물 앞에서 A를 누르면 조사한다.'],
  walk: ['마을을 산책하는 중...'],
  blocked: ['이쪽으로는 갈 수 없다.'],
  nothing: ['특별한 것은 없는 것 같다.'],
  tree: ['튼튼한 나무다.'],
  pond: ['물고기가 헤엄치고 있다.', '...버그는 없는 것 같다.'],
  near: {
    smithy: ['기술 대장간이다.', 'A를 눌러 장비를 구경하자.'],
    library: ['블로그 도서관이다.', 'A를 눌러 들어가 보자.'],
    studio: ['미니어처 공방이다.', 'A를 눌러 들어가 보자.'],
    mailbox: ['우체통이다.', 'A를 눌러 살펴보자.'],
    cat: ['고양이가 이쪽을 보고 있다.', 'A를 눌러 말을 걸자.'],
  },
  pot: (n, total) => ['물감을 주웠다!', `남은 물감은 ${total - n}개.`],
  clear: (times) => ['물감을 전부 모았다! 축하해!', `모두의 힘으로 ${times}번째 완성.`, '새 물감이 마을에 흩어졌다.'],
};

// A를 누를 때마다 다음 페이지로 넘어간다.
export const PAGES = {
  smithy: [
    ['[언어]', 'JavaScript, TypeScript', 'Java, Korean'],
    ['[프론트엔드]', 'React, Next.js', 'Tailwind, styled-components'],
    ['[백엔드]', 'Node.js, Express, NestJS', 'Spring, MySQL, Redis'],
    ['[도구]', 'VSCode, WebStorm, Jenkins', 'AWS, Docker, Jira'],
    ['[도구]', 'Postman, RedisInsight', 'Confluence, Sourcetree'],
  ],
  library: [['개발 이야기가 꽂혀 있다.', 'BLOG 링크를 열면', '읽을 수 있다.']],
  studio: [['작은 미니어처를 칠하는 곳.', 'HOBBY 링크를 열면', '작품을 볼 수 있다.']],
  mailbox: [['편지를 보낼 수 있다.', 'MAIL 링크를 열어 보자.']],
  cat: [
    ['야옹.'],
    ['야옹. (모두가 함께', '이 캐릭터를 움직인대.)'],
    ['야옹! (밤에도 놀러 와.)'],
  ],
};

export const LABELS = { steps: '걸음', pots: '물감', clears: '완성' };

// 실시간 게임 페이지에서 해당 장소와 대화할 때 나타나는 링크.
export const LINKS = {
  library: { label: '블로그 열기', url: 'https://medium.com/painting-mini' },
  studio: { label: '작품 보러 가기', url: 'https://www.instagram.com/painting_mini/' },
  mailbox: { label: '메일 쓰기', url: 'mailto:yoo8960@gmail.com' },
};
