#!/usr/bin/env bash
# 서버 주소를 넣어 프로필 README를 만든다. 사용법: scripts/apply-readme.sh https://game.example.com
set -euo pipefail
url=${1%/}
[[ $url =~ ^https://[A-Za-z0-9.-]+$ ]] || { echo "https://도메인 형식으로 입력하세요" >&2; exit 1; }
cd "$(dirname "$0")/.."
sed "s|{{GAME_URL}}|$url|g" README.template.md > ../README.md
echo "README.md 를 $url 주소로 만들었습니다."
