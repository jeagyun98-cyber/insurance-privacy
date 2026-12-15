# 인스타 상담 신청 퍼널 (vision-jgyun-consult)

인스타그램 **@vision_jgyun** 프로필에 연결하는 모바일 상담 신청 페이지입니다.
신청 내용은 Google Apps Script를 거쳐 구글 시트에 자동 저장되고, 텔레그램으로 알림이 옵니다.

## 구성

| 파일 | 역할 |
| --- | --- |
| `index.html` | 상담 신청 랜딩페이지 (모바일 390px 최적화, 이 파일 하나로 동작) |
| `apps-script/Code.gs` | 구글 시트 저장 + 텔레그램 알림 (Apps Script) |
| `SETUP.md` | 연결 순서 (약 2분) |

## 지금 상태 (2026-12-16)

- 랜딩페이지 : 배포 완료
- 구글 시트 : `[우재균 보험전문가] 인스타 상담 신청 DB` 생성 완료 (헤더 입력 완료)
- 남은 단계 : 텔레그램 봇 토큰 발급 → Apps Script 붙여넣기 → 웹앱 배포 → `index.html`의 `APPS_SCRIPT_URL`에 배포 URL 입력

## 심의·법규 기준

- 과장 표현("무조건 절감", "100% 지급" 등) 사용 금지
- "가입 권유가 아닌 상담 신청 접수 페이지"임을 본문과 안내사항에 명시
- 개인정보 수집·이용 동의 필수, 수집 항목·목적·보유 기간·파기 명시
- 개인정보처리방침 전문 : https://jeagyun98-cyber.github.io/insurance-privacy/

## 연락

- 카카오톡 오픈채팅 : https://open.kakao.com/o/sQliRM0i
- 인스타그램 : https://www.instagram.com/vision_jgyun/
