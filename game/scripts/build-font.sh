#!/usr/bin/env bash
# src/content.js 의 글자만 남긴 작은 폰트를 만든다. 사용법: scripts/build-font.sh <Galmuri9.ttf> <Galmuri9.bdf>
# 필요: pip install fonttools brotli / 원본 폰트: https://github.com/quiple/galmuri
set -euo pipefail
font=$(realpath "$1")
bdf=$(realpath "$2")
cd "$(dirname "$0")/.."
pyftsubset "$font" --text-file=src/content.js --unicodes=U+0020-007E \
  --flavor=woff2 --layout-features='' --output-file=assets/galmuri9-subset.woff2
LC_ALL=C.UTF-8 grep -oP '[^\x00-\x7F]' src/content.js | LC_ALL=C sort -u | tr -d '\n' > assets/font-chars.txt
node scripts/build-bitmap-font.js "$bdf"
