#!/usr/bin/env bash
# insurance-privacy 저장소 배포 스크립트
# 사용: bash projects/insurance-meta-ads/web/deploy.sh
# 전제: gh 가 jeagyun98-cyber 로 로그인되어 있고, 해당 저장소에 쓸 권한이 있을 것.
set -uo pipefail
OWNER=jeagyun98-cyber
REPO=insurance-privacy
BRANCH=main
URL="https://${OWNER}.github.io/${REPO}/"
cd "$(dirname "$0")" || exit 1

echo "== 1) 저장소 확인 =="
if gh repo view "${OWNER}/${REPO}" >/dev/null 2>&1; then
  echo "이미 존재: ${OWNER}/${REPO}"
else
  echo "생성 시도: ${OWNER}/${REPO}"
  gh repo create "${OWNER}/${REPO}" --public \
    --description "아윤아빠의 보험노트 개인정보처리방침 (Meta 잠재고객 광고용)" || {
      echo "!! 저장소 생성 실패 — GitHub App 토큰은 저장소를 만들 수 없습니다. 사용자가 웹에서 빈 저장소를 만들고 Pickle GitHub 연결에 추가해야 합니다." >&2
      exit 2
    }
fi

echo "== 2) 커밋 & 푸시 =="
git init -q 2>/dev/null
git -c user.name="우재균" -c user.email="jeagyun98-cyber@users.noreply.github.com" add -A
git -c user.name="우재균" -c user.email="jeagyun98-cyber@users.noreply.github.com" \
  commit -m "개인정보처리방침 페이지 배포" >/dev/null 2>&1 || echo "(변경 없음)"
git branch -M "$BRANCH"
git remote remove origin 2>/dev/null
git remote add origin "https://github.com/${OWNER}/${REPO}.git"
git push -u origin "$BRANCH" || { echo "!! 푸시 실패" >&2; exit 3; }

echo "== 3) GitHub Pages 활성화 =="
gh api -X POST "repos/${OWNER}/${REPO}/pages" \
  -f "source[branch]=${BRANCH}" -f "source[path]=/" >/dev/null 2>&1 \
  || gh api -X PUT "repos/${OWNER}/${REPO}/pages" \
  -f "source[branch]=${BRANCH}" -f "source[path]=/" >/dev/null 2>&1 \
  || echo "(Pages 설정 API 실패 — 저장소 Settings > Pages 에서 Branch: main / root 로 직접 켜야 함)"

echo "== 4) 접속 확인 =="
for i in $(seq 1 30); do
  code=$(curl -s -o /dev/null -w '%{http_code}' "$URL")
  echo "  [$i] $URL -> $code"
  if [ "$code" = "200" ]; then echo "LIVE: $URL"; exit 0; fi
  sleep 10
done
echo "아직 200 아님 (마지막 코드: ${code:-none}). 몇 분 뒤 다시 확인하세요: $URL" >&2
exit 4
