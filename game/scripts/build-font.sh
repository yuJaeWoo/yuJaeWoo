#!/usr/bin/env bash
# 게임에 나오는 글자만 남긴 작은 폰트를 만든다. 사용법: scripts/build-font.sh <Galmuri9.ttf>
# 필요: pip install fonttools brotli / 원본 폰트: https://github.com/quiple/galmuri
set -euo pipefail
font=$(realpath "$1")
cd "$(dirname "$0")/.."
sources=(src/content.js src/play.js src/play.html)
chars=$(LC_ALL=C.UTF-8 grep -ohP '[^\x00-\x7F]' "${sources[@]}" | LC_ALL=C sort -u | tr -d '\n')
printf %s "$chars" > assets/font-chars.txt
pyftsubset "$font" --text-file=assets/font-chars.txt --unicodes=U+0020-007E \
  --flavor=woff2 --layout-features='' --output-file=assets/galmuri9-subset.woff2
