# 도트 마을 게임 서버

GitHub 프로필 README 안에서 버튼으로 플레이하는 게임입니다. 버튼(`/go/*`)을 누르면 서버가 캐릭터를 옮긴 뒤 프로필로 돌려보내고, README의 `/screen.svg`가 새 화면을 보여줍니다. `/play`는 새로고침 없이 키보드와 터치로 움직이는 실시간 게임이며, 프로필과 같은 캐릭터를 움직입니다. 외부 라이브러리와 DB 없이 Node.js만 사용합니다.

## Oracle Cloud에 배포하기

### 1. 주소 정하기

HTTPS로 접속할 수 있는 주소가 필요합니다. 도메인이 있으면 서버의 공인 IP로 A 레코드를 연결합니다. 없으면 `203-0-113-10.sslip.io`처럼 공인 IP의 점을 `-`로 바꾼 주소를 쓸 수 있습니다.

### 2. 포트 열기 (80, 443)

Oracle은 두 곳을 모두 열어야 합니다.

- **콘솔**: 인스턴스의 VCN → Security List → Ingress Rules에 TCP 80, 443 추가 (Source `0.0.0.0/0`)
- **서버 안 (Ubuntu 이미지)**:

```bash
sudo iptables -I INPUT -p tcp -m multiport --dports 80,443 -j ACCEPT && sudo netfilter-persistent save
```

- **서버 안 (Oracle Linux 이미지)**:

```bash
sudo firewall-cmd --permanent --add-service=http --add-service=https && sudo firewall-cmd --reload
```

### 3. 실행하기

서버에 Docker와 Docker Compose가 설치되어 있어야 합니다. 저장소를 받은 뒤 `game` 폴더에서 실행합니다.

```bash
echo "GAME_DOMAIN=여기에-주소" > .env
```

```bash
docker compose --profile https up -d --build
```

`https://주소/screen.svg`에서 마을이 보이면 성공입니다.

**이미 nginx 등이 80/443을 쓰고 있다면** `--profile https`를 빼고 실행한 뒤, 기존 웹 서버에서 `127.0.0.1:3000`으로 연결합니다.

```nginx
location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}
```

### 4. 프로필에 적용하기

서버가 동작하는 것을 확인한 다음 실행합니다. 프로필 `README.md`를 덮어씁니다.

```bash
scripts/apply-readme.sh https://여기에-주소
```

변경된 `README.md`를 `main`에 올리면 프로필에 나타납니다.

## 수정하기

| 바꿀 것 | 파일 |
|---|---|
| 대사, 기술 스택 | `src/content.js` (수정 후 `scripts/build-font.sh` 실행) |
| 지도, 규칙 | `src/world.js` |
| 도트 그림 | `src/sprites.js`, `src/scene.js`, `src/render.js` |
| 실시간 게임 페이지 | `src/play.html`, `src/play.js` (한글 수정 후 `scripts/build-font.sh` 실행) |
| 프로필 배치, 링크 | `README.template.md` |

테스트는 `npm test`로 실행합니다.

폰트는 [Galmuri9](https://github.com/quiple/galmuri)에서 필요한 글자만 추린 것이며, 라이선스는 `assets/GALMURI-OFL.md`에 있습니다.
