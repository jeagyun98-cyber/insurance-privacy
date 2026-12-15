# 연결 가이드 (약 2분)

지금 상태: **랜딩페이지 배포 완료 + 구글 시트 생성 완료**. 남은 것은 **텔레그램 봇 토큰 발급 → Apps Script 붙여넣기 → 웹앱 배포 → 배포 URL을 페이지에 입력** 4단계입니다.

| 항목 | 값 |
| --- | --- |
| 랜딩페이지 | https://jeagyun98-cyber.github.io/insurance-privacy/consult/ |
| 구글 시트 | https://docs.google.com/spreadsheets/d/1VXvQs8szEZNzXUruYshfn1iGW72hLSLOv9IMMb6vI2Q/edit |
| 시트 ID | `1VXvQs8szEZNzXUruYshfn1iGW72hLSLOv9IMMb6vI2Q` |
| 시트 헤더 | 신청일시 · 이름 · 연락처 · 거주지역 · 관심분야 · 궁금한 내용 · 상담상태 · 비고 |
| Apps Script 파일 | 이 폴더의 `Code.gs` |
| 복사용 주소 | https://jeagyun98-cyber.github.io/insurance-privacy/consult/apps-script/Code.gs |

---

## 1단계. 텔레그램 봇 만들고 토큰 받기 (40초)

1. 폰 텔레그램에서 검색창에 **`@BotFather`** 입력 → 대화 열기.
2. **`/newbot`** 전송 → 봇 이름 입력(예: `우재균 상담알림`) → 봇 아이디 입력(예: `woo_consult_bot`, 끝이 `bot`이어야 함).
3. BotFather가 주는 **토큰**을 복사합니다. 모양은 `1234567890:AAExxxxxxxxxxxxxxxxxxxxxxxxxx` 입니다. **이 토큰은 비밀번호와 같습니다. 다른 사람에게 보내거나 GitHub에 올리지 마세요.**
4. 방금 만든 봇과의 대화를 열고 **`/start`** 를 한 번 보냅니다. (이걸 안 하면 알림이 오지 않습니다.)

## 2단계. 내 chat id 확인 (20초)

브라우저 주소창에 아래를 붙여넣고, `<TOKEN>` 부분만 1단계 토큰으로 바꿔서 엽니다.

```
https://api.telegram.org/bot<TOKEN>/getUpdates
```

`"chat":{"id":812345678, ...}` 처럼 **`"id":` 뒤 숫자**가 내 chat id입니다. (앞에 `-`가 붙는 경우도 있으니 있는 그대로 복사)

## 3단계. Apps Script에 붙여넣고 배포 (1분)

1. https://script.google.com 접속 → **새 프로젝트**.
2. 왼쪽 `Code.gs` 안의 기본 내용을 **전부 지우고**, 이 폴더의 `Code.gs` 내용을 통째로 붙여넣습니다.
   (복사용 주소: https://jeagyun98-cyber.github.io/insurance-privacy/consult/apps-script/Code.gs → 전체 선택 후 복사)
3. 맨 위 설정 4줄만 확인합니다.
   ```js
   var SPREADSHEET_ID = '1VXvQs8szEZNzXUruYshfn1iGW72hLSLOv9IMMb6vI2Q'; // 그대로 두기
   var TELEGRAM_BOT_TOKEN = '';  // ← 1단계 토큰 붙여넣기
   var TELEGRAM_CHAT_ID   = '';  // ← 2단계 숫자 붙여넣기
   ```
4. 저장(Ctrl+S) → 상단 함수 선택에서 **`testTelegram`** 고르고 **실행** → 처음 한 번 권한 승인(계정 선택 → 고급 → 이동 → 허용). 텔레그램에 테스트 메시지가 오면 성공.
5. **`testInsert`** 도 실행 → 시트에 `테스트` 행 1개가 추가되면 저장까지 정상입니다. (확인 후 그 행은 지워도 됩니다.)
6. 오른쪽 위 **배포 → 새 배포 → 유형: 웹앱**
   - 설명: `consult funnel`
   - **실행 계정: 나**
   - **액세스 권한: 모든 사용자** ← 중요. `모든 사용자`가 아니면 신청이 저장되지 않습니다.
   - **배포** → **웹앱 URL**(`https://script.google.com/macros/s/AKfycb.../exec`)을 복사합니다.

> 코드를 고칠 일이 있으면 **배포 → 배포 관리 → 수정(연필) → 버전: 새 버전 → 배포** 로 다시 배포해야 반영됩니다.

## 4단계. 배포 URL을 랜딩페이지에 넣기 (10초)

방법 A — 콩떡에게 그대로 주기 (가장 쉬움)
> 3단계에서 복사한 웹앱 URL을 콩떡에게 보내면, 페이지에 넣어서 바로 배포해 드립니다.

방법 B — 직접 넣기
1. https://github.com/jeagyun98-cyber/insurance-privacy/blob/main/consult/index.html 열기
2. 오른쪽 위 **연필(Edit)** 클릭
3. `const APPS_SCRIPT_URL = "";` 를 찾아 따옴표 안에 웹앱 URL을 넣습니다.
   ```js
   const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycb.../exec";
   ```
4. **Commit changes** → 1~2분 뒤 페이지에 반영됩니다.

## 5단계. 실제 테스트 (30초)

1. 폰에서 https://jeagyun98-cyber.github.io/insurance-privacy/consult/ 을 엽니다.
2. 이름·연락처·거주 지역·동의 체크 후 **30초 무료 점검 신청하기**.
3. 확인할 것 3가지
   - 화면에 **신청이 접수되었습니다** 가 뜬다
   - 텔레그램에 **🔔 새 상담 신청이 도착했어요!** 알림이 온다
   - 구글 시트에 방금 입력한 내용이 한 줄 추가된다
4. 테스트로 들어간 행은 시트에서 지우면 됩니다.

---

## 문제가 생기면

| 증상 | 확인 |
| --- | --- |
| 신청은 되는데 시트에 안 쌓임 | 3단계 6번 **액세스 권한: 모든 사용자** 인지 확인 후 재배포 |
| 텔레그램 알림이 안 옴 | 봇과 대화창에서 `/start` 를 보냈는지, `testTelegram` 실행 결과가 `전송 성공`인지 확인 |
| 페이지에 "온라인 접수가 잠시 어렵습니다" | 4단계가 아직 안 된 상태입니다. `APPS_SCRIPT_URL` 을 채우면 해결 |
| 코드를 고쳤는데 반영 안 됨 | 새 버전으로 **다시 배포** 필요 |
| 신청이 두 번 저장됨 | 같은 이름·연락처는 2분 안에 한 번만 저장됩니다(중복 방지). 2분 뒤 다른 신청은 정상 저장 |

## 개인정보·심의 메모

- 페이지에는 과장 문구 없이 "가입 권유가 아닌 상담 신청 접수" 문구와 안내사항 4줄을 넣었습니다.
- 개인정보 수집·이용 동의(필수)와 개인정보처리방침 링크(https://jeagyun98-cyber.github.io/insurance-privacy/)가 들어가 있습니다.
- 상담 연락은 기존 기준대로 **카카오톡 오픈채팅(open.kakao.com/o/sQliRM0i)** 만 노출하고 전화번호는 페이지에 쓰지 않았습니다. (번호 노출이 필요하면 말씀해 주세요.)
- 심의필 번호가 나오면 페이지 하단에 넣을 수 있습니다(현재는 자리 없음).
