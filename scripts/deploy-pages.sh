#!/usr/bin/env bash
# GitHub Pages 배포 스크립트.
# 사용법: ./scripts/deploy-pages.sh [owner/repo]
# 전제: 저장소가 이미 존재하고(공개), gh 인증이 그 저장소에 접근 가능해야 한다.
set -euo pipefail

REPO="${1:-secret26ds-cloud/gwangyeok-2027}"
OWNER="${REPO%%/*}"
NAME="${REPO##*/}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "▶ 1/5 소스 푸시 (main)"
git push -u origin main

echo "▶ 2/5 빌드 (base=/$NAME/)"
# vite.config.ts 의 base 를 저장소 이름에 맞춘다
sed -i.bak "s|base: '/[^']*/'|base: '/$NAME/'|" vite.config.ts && rm -f vite.config.ts.bak
npx tsc --noEmit
npx vite build

echo "▶ 3/5 gh-pages 브랜치에 dist 푸시"
TMP="$(mktemp -d)"
cp -r dist/. "$TMP/"
touch "$TMP/.nojekyll"
(
  cd "$TMP"
  git init -q -b gh-pages
  git add -A
  git -c user.name="deploy-bot" -c user.email="deploy@local" commit -q -m "deploy: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  git remote add origin "https://github.com/$REPO.git"
  git push -f origin gh-pages
)
rm -rf "$TMP"

echo "▶ 4/5 GitHub Pages 활성화 (gh-pages / root)"
if gh api "repos/$REPO/pages" >/dev/null 2>&1; then
  gh api -X PUT "repos/$REPO/pages" -f "source[branch]=gh-pages" -f "source[path]=/" >/dev/null || true
else
  gh api -X POST "repos/$REPO/pages" -f "source[branch]=gh-pages" -f "source[path]=/" >/dev/null || true
fi

echo "▶ 5/5 확인"
URL="https://${OWNER}.github.io/${NAME}/"
for i in $(seq 1 30); do
  CODE="$(curl -s -o /dev/null -w '%{http_code}' "$URL" || true)"
  echo "  ($i) $URL → $CODE"
  [ "$CODE" = "200" ] && break
  sleep 10
done
echo "완료: $URL"
