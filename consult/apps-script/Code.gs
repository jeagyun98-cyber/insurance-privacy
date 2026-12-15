/**
 * =====================================================================
 *  인스타 상담 신청 퍼널 → 구글 시트 자동 저장 + 텔레그램 알림
 *  파일: Code.gs   (Google Apps Script)
 *  대상 시트: [우재균 보험전문가] 인스타 상담 신청 DB
 *  연결 페이지: https://jeagyun98-cyber.github.io/vision-jgyun-consult/
 * =====================================================================
 *  ── 설정은 아래 4줄만 확인하면 끝 ──
 *  1) SPREADSHEET_ID : 시트 주소의 /d/ 와 /edit 사이 값 (이미 채워져 있음)
 *  2) TELEGRAM_BOT_TOKEN : 텔레그램 @BotFather 에서 받은 토큰
 *  3) TELEGRAM_CHAT_ID   : 알림 받을 본인 텔레그램 chat id
 *  4) 배포 → 새 배포 → 웹앱 → 실행 계정: 나 / 액세스: 모든 사용자
 * =====================================================================
 */

// ── 1. 설정 ───────────────────────────────────────────────────────────
var SPREADSHEET_ID = '1VXvQs8szEZNzXUruYshfn1iGW72hLSLOv9IMMb6vI2Q'; // [우재균 보험전문가] 인스타 상담 신청 DB
var SHEET_NAME     = '시트1';          // 비워두면 첫 번째 시트 사용
var TELEGRAM_BOT_TOKEN = '';           // 예) '1234567890:AAExxxxxxxxxxxxxxxxxxxxxxxxxxx'
var TELEGRAM_CHAT_ID   = '';           // 예) '812345678'
var TZ = 'Asia/Seoul';

// 헤더 순서 (A~H). 이 순서가 바뀌면 시트도 바꿔야 함.
var HEADERS = ['신청일시', '이름', '연락처', '거주지역', '관심분야', '궁금한 내용', '상담상태', '비고'];

// 같은 사람이 2분 안에 두 번 들어온 경우(따닥/중복 전송) 한 번만 저장
var DUP_WINDOW_SEC = 120;

// ── 2. 웹앱 진입점 ────────────────────────────────────────────────────

/** 브라우저로 URL 열었을 때: 배포가 살아있는지 확인용 */
function doGet(e) {
  return ContentService.createTextOutput(JSON.stringify({
    ok: true,
    service: 'insta-consult-funnel',
    message: '상담 신청 접수 서버가 정상 작동 중입니다.',
    sheet: SpreadsheetApp.openById(SPREADSHEET_ID).getUrl(),
    telegram: (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) ? 'on' : 'off',
    time: Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss')
  })).setMimeType(ContentService.MimeType.JSON);
}

/** 랜딩페이지에서 POST 로 들어오는 신청 접수 */
function doPost(e) {
  var data;
  try {
    data = parsePayload_(e);
  } catch (err) {
    return json_({ ok: false, error: 'bad_payload', message: String(err) });
  }

  var name     = clean_(data.name);
  var phone    = clean_(data.phone);
  var region   = clean_(data.region);
  var interest = Array.isArray(data.interest) ? data.interest.join(', ') : clean_(data.interest);
  var memo     = clean_(data.memo);
  var agree    = String(data.agree === false ? 'N' : (data.agree || 'Y'));

  if (!name)  return json_({ ok: false, error: 'missing_name' });
  if (!phone) return json_({ ok: false, error: 'missing_phone' });
  if (agree === 'N') return json_({ ok: false, error: 'consent_required' });

  var now  = new Date();
  var stamp = Utilities.formatDate(now, TZ, 'yyyy-MM-dd HH:mm:ss');

  var sheet;
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000); // 동시에 두 명이 신청해도 행이 겹치지 않게
    sheet = getSheet_();

    if (isDuplicate_(sheet, name, phone)) {
      return json_({ ok: true, duplicate: true, message: '이미 접수된 신청입니다.' });
    }

    var note = data.page ? '인스타 퍼널' : '인스타 퍼널';
    sheet.appendRow([stamp, name, phone, region, interest, memo, '신청', note]);

    // 데이터 행 서식: 날짜열 가운데, 줄바꿈 허용
    var row = sheet.getLastRow();
    sheet.getRange(row, 1, 1, HEADERS.length)
      .setVerticalAlignment('middle')
      .setBorder(true, null, true, null, null, null, '#E3E7EF', SpreadsheetApp.BorderStyle.SOLID);
  } catch (err) {
    return json_({ ok: false, error: 'sheet_failed', message: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }

  // ── 텔레그램 알림 (토큰·chat id 가 있을 때만) ──
  var alert = 'off';
  try {
    if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
      alert = sendTelegram_(buildMessage_({
        stamp: stamp, name: name, phone: phone, region: region,
        interest: interest, memo: memo
      })) ? 'sent' : 'failed';
    }
  } catch (err) {
    alert = 'failed';
  }

  return json_({
    ok: true,
    stamp: stamp,
    telegram: alert,
    sheetUrl: SpreadsheetApp.openById(SPREADSHEET_ID).getUrl()
  });
}

// ── 3. 내부 함수 ──────────────────────────────────────────────────────

/** JSON 본문 / 폼 전송(payload) / 일반 파라미터를 모두 받아 하나의 객체로 */
function parsePayload_(e) {
  if (!e) return {};
  var raw = '';
  if (e.postData && e.postData.contents) raw = e.postData.contents;

  // 1) 순수 JSON 본문
  if (raw) {
    try {
      var j = JSON.parse(raw);
      if (j && typeof j === 'object') return j;
    } catch (ignore) {}
  }

  // 2) form-urlencoded (payload=JSON 문자열) 또는 일반 필드
  if (e.parameter && Object.keys(e.parameter).length) {
    if (e.parameter.payload) {
      try { return JSON.parse(e.parameter.payload); } catch (ignore) {}
    }
    return e.parameter;
  }

  // 3) 본문이 "a=1&b=2" 형태로만 온 경우
  if (raw && raw.indexOf('=') > -1) {
    var out = {};
    raw.split('&').forEach(function (pair) {
      var kv = pair.split('=');
      if (kv.length === 2) out[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1].replace(/\+/g, ' '));
    });
    return out;
  }
  return {};
}

function clean_(v) {
  if (v === null || v === undefined) return '';
  return String(v).replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500);
}

function getSheet_() {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sh = SHEET_NAME ? ss.getSheetByName(SHEET_NAME) : ss.getSheets()[0];
  if (!sh) sh = ss.getSheets()[0];
  // 헤더가 비어 있으면 자동으로 채움
  var first = sh.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  if (first.join('') === '') {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sh.getRange(1, 1, 1, HEADERS.length)
      .setFontWeight('bold').setFontColor('#FFFFFF').setBackground('#0E1B33')
      .setHorizontalAlignment('center');
    sh.setFrozenRows(1);
  }
  return sh;
}

/** 같은 이름+연락처가 최근 2분 안에 이미 들어왔으면 true */
function isDuplicate_(sheet, name, phone) {
  var last = sheet.getLastRow();
  if (last < 2) return false;
  var from = Math.max(2, last - 19);
  var rows = sheet.getRange(from, 1, last - from + 1, 3).getValues();
  var now = new Date().getTime();
  var digits = String(phone).replace(/\D/g, '');
  for (var i = rows.length - 1; i >= 0; i--) {
    var rPhone = String(rows[i][2] || '').replace(/\D/g, '');
    var rName = String(rows[i][1] || '').trim();
    if (rPhone !== digits || rName !== name) continue;
    var t = toDate_(rows[i][0]);
    if (t && Math.abs(now - t.getTime()) <= DUP_WINDOW_SEC * 1000) return true;
  }
  return false;
}

function toDate_(v) {
  if (v instanceof Date) return v;
  var s = String(v || '').trim();
  if (!s) return null;
  var m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/);
  if (!m) return null;
  return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
}

function buildMessage_(d) {
  var lines = [
    '🔔 새 상담 신청이 도착했어요!',
    '이름 : ' + d.name,
    '연락처 : ' + d.phone,
    '거주지역 : ' + (d.region || '-'),
    '관심분야 : ' + (d.interest || '-'),
    '내용 : ' + (d.memo ? d.memo : '-'),
    '접수 : ' + d.stamp
  ];
  return lines.join('\n');
}

function sendTelegram_(text) {
  var url = 'https://api.telegram.org/bot' + TELEGRAM_BOT_TOKEN + '/sendMessage';
  var res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({
      chat_id: TELEGRAM_CHAT_ID,
      text: text,
      disable_web_page_preview: true
    }),
    muteHttpExceptions: true
  });
  var code = res.getResponseCode();
  if (code !== 200) {
    console.error('telegram ' + code + ' ' + res.getContentText());
    return false;
  }
  return true;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ── 4. 직접 실행해서 확인하는 도구 ────────────────────────────────────

/** 편집기에서 한 번 실행 → 시트에 테스트 행 1개 + 텔레그램 테스트 알림 */
function testInsert() {
  var res = doPost({ postData: { contents: JSON.stringify({
    name: '테스트', phone: '010-0000-0000', region: '경기 남부(화성·수원·용인·오산 등)',
    interest: '보험료 절감, 기타 상담', memo: 'Apps Script 연결 확인용 테스트입니다.', agree: 'Y', page: 'test'
  }) } });
  Logger.log(res.getContent());
}

/** 텔레그램만 따로 확인 */
function testTelegram() {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    Logger.log('토큰 또는 chat id 가 비어 있습니다.');
    return;
  }
  Logger.log(sendTelegram_('🔔 텔레그램 연결 테스트입니다. 이 메시지가 보이면 정상입니다.') ? '전송 성공' : '전송 실패');
}

/** 헤더와 서식을 다시 맞춤 (행이 밀렸을 때) */
function repairHeaders() {
  var sh = getSheet_();
  sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  sh.getRange(1, 1, 1, HEADERS.length)
    .setFontWeight('bold').setFontColor('#FFFFFF').setBackground('#0E1B33')
    .setHorizontalAlignment('center');
  sh.setFrozenRows(1);
  Logger.log('헤더 정리 완료');
}
