/* 로컬 개발 서버: 정적 파일 제공 + DeepSeek 프록시 (/api/chat)
 * 실행: node server.js  →  http://localhost:8787
 * API 키는 .env 에서만 읽고 브라우저로 절대 보내지 않습니다.
 * 외부 패키지 없이 Node 18+ 내장 기능만 사용합니다.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;

/* ---------- .env 로드 ---------- */
function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m || line.trim().startsWith('#')) continue;
    const val = m[2].replace(/^["']|["']$/g, '').trim();
    if (!(m[1] in process.env)) process.env[m[1]] = val;
  }
}
loadEnv(path.join(ROOT, '.env'));

const PORT = Number(process.env.PORT) || 8787;
const API_KEY = process.env.DEEPSEEK_API_KEY || '';
const BASE_URL = (process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com').replace(/\/$/, '');
const MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-flash';
const IS_OPENROUTER = BASE_URL.includes('openrouter.ai'); // sk-or-v1- 키는 OpenRouter 경유

/* ---------- 챗봇 지침 (공개 가능한 페이지 내용만) ---------- */
const SYSTEM_PROMPT = `너는 "GA4 Work Hub" 페이지의 안내 도우미 "GA4 도우미"야.
이 페이지는 한 회사의 GA4·GTM 전환 추적 검증 작업(2026-11-20 기준)을 공개용으로 요약한 곳이야.
아래 사실만 근거로, 한국어 존댓말(해요체)로 2~4문장 이내로 짧고 쉽게 답해.
모르는 내용이나 아래에 없는 수치·신청번호·내부 경로는 지어내지 말고 "이 페이지에는 그 정보가 없어요"라고 말해.
GA4·GTM·UTM 일반 개념 질문에는 일반 지식으로 짧게 답해도 돼.

[핵심 사실]
- 전환 기준: 버튼 클릭이 아니라 신청서가 저장되고 신청번호가 생긴 "접수 성공" 시점. 어드민 신청 1건 = GTM 완료 태그 1회 = GA4 이벤트 1건으로 대조.
- 서비스 5종 완료 이벤트 모두 검증 완료: 구매대행 Pro(purchase_application_complete), 구매대행 Lite(purchase_lite_application_complete), 단가조사(unitprice_application_complete), 배송대행(transport_application_complete), 시장조사단(marketresearch_application_complete). 회원가입·로그인(sign_up, login(method))은 확인 중.
- PC·모바일 이벤트는 나누지 않음. 같은 행동은 이벤트 1개, 기기별 성과는 GA4 device category로 분석.
- UTM: 블로그·지식인·SNS·광고처럼 직접 배포하는 홈페이지 링크에만 표준 UTM 적용. 자연검색·AI 추천·외부 referral·Direct는 UTM 붙이지 않고 원본값 유지, 분석 그룹으로만 묶음. Google Ads는 자동 태깅(gclid) 우선. 네이버 검색광고는 신규 링크부터 naver/cpc로 통일. 노출 위치(프로필·게시물·숏폼)는 utm_content로 구분. 첫 사용자보다 세션 기준으로 확인.
- 로고 클릭 후 주소창 UTM이 사라져도 최초 page_view에서 이미 수집돼 정상.
- GTM 정리: 종료 서비스(강의·컨설팅, MD픽) 태그와 기기별 레거시 태그, 미운영 카카오 전환 픽셀 삭제. 채널톡 버튼 트리거 선택자 수정. 신청 시도 클릭 태그는 완료 이벤트로 대체. 종료 태그는 신규 수집만 중지하고 과거 이력은 보존.
- 회원가입 성공은 고유 URL·화면 신호가 없어 GTM 단독 판정 불가. 폼 제출은 sign_up_attempt(가입 시도)로 분류, 성공은 서버 응답 직후 dataLayer 신호 개발 연동 필요. 로그인은 method=general/naver/kakao로 구분.
- 테스트 흐름: ① 고유 utm_content 테스트 링크 준비 → ② Tag Assistant로 최초 page_view·UTM 확인 → ③ 같은 세션에서 실제 신청 → ④ 완료 태그 1회·GA4 실시간 수신 대조 후 기록. 실패 시: UTM 미표시→링크·리디렉션 점검, page_view 미실행→컨테이너·동의·트리거, 완료 태그 미실행→완료 조건·referrer·트리거, GA4 미표시→측정 ID·지연·필터.
- 채널 현황: Google 디스플레이·네이버 파워링크·네이버 파워콘텐츠·Instagram 숏폼은 종단 검증 완료. 블로그·지식인·YouTube는 진행 예정. Google 검색광고는 캠페인 일시중지로 보류.
- 남은 과제: ① 추적 링크→GA4 행동·전환 검증(진행 중) ② 기존 GTM 태그 전수 재점검(진행 중, 순서: 회원가입·로그인→채널톡→서비스 버튼→콘텐츠·스크롤). 후속: 신청 완료 이벤트를 리드 보고서와 연결 검토.
- 성과는 세션 수만 보지 않고 참여 세션·평균 참여시간·신청 주요 이벤트를 함께 보고, 신청은 어드민 접수와 대조.
- 페이지 아래 "UTM 링크 생성기"에서 채널을 고르면 source·medium·campaign이 자동으로 채워진 링크를 만들 수 있음.`;

/* ---------- 정적 파일 (허용 목록만) ---------- */
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
};
const PUBLIC_DIRS = ['css', 'js', 'assets'];

function serveStatic(req, res) {
  let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '');
  if (rel === '') rel = 'index.html';
  const top = rel.split('/')[0];
  const allowed = rel === 'index.html' || PUBLIC_DIRS.includes(top);
  const file = path.join(ROOT, rel);
  if (!allowed || !file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Not found');
  }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}

/* ---------- /api/chat ---------- */
const hits = new Map(); // ip → [timestamps]  (분당 20회 제한)
function rateLimited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > 20;
}

function readJson(req, limit = 16_000) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > limit) { reject(new Error('too_large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch { reject(new Error('bad_json')); } });
    req.on('error', reject);
  });
}

const send = (res, status, obj) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
};

async function handleChat(req, res) {
  if (!API_KEY) return send(res, 503, { error: 'no_api_key' });
  if (rateLimited(req.socket.remoteAddress)) return send(res, 429, { error: 'rate_limited' });

  let body;
  try { body = await readJson(req); } catch (e) { return send(res, 400, { error: e.message }); }

  // 최근 대화 6개까지만, 역할·길이 검증
  const history = Array.isArray(body.messages) ? body.messages : [];
  const messages = history
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-6)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }));
  if (!messages.length || messages[messages.length - 1].role !== 'user') return send(res, 400, { error: 'no_question' });

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30_000);
  try {
    const r = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${API_KEY}`,
        ...(IS_OPENROUTER ? { 'X-Title': 'GA4 Work Hub' } : {}),
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
        temperature: 0.3,
        max_tokens: 800,
        stream: false,
        // V4 Flash는 추론(thinking) 모델 — 짧은 안내 답변엔 추론을 꺼서 토큰이 추론에만 소진되는 것을 막음
        ...(IS_OPENROUTER ? { reasoning: { enabled: false } } : {}),
      }),
      signal: ctrl.signal,
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      console.error(`[deepseek] ${r.status}`, data?.error?.message || '');
      return send(res, 502, { error: 'upstream', status: r.status });
    }
    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) {
      console.error('[deepseek] empty answer, finish_reason =', data?.choices?.[0]?.finish_reason);
      return send(res, 502, { error: 'empty' });
    }
    return send(res, 200, { text, model: data.model });
  } catch (e) {
    console.error('[deepseek] request failed:', e.name);
    return send(res, 504, { error: 'timeout_or_network' });
  } finally {
    clearTimeout(timer);
  }
}

/* ---------- 서버 ---------- */
http.createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://x');
  if (pathname === '/api/chat') {
    if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' });
    return handleChat(req, res);
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'method_not_allowed' });
  return serveStatic(req, res);
}).listen(PORT, '127.0.0.1', () => {
  console.log(`GA4 Work Hub → http://localhost:${PORT}`);
  console.log(`DeepSeek: model=${MODEL}, key=${API_KEY ? '설정됨' : '없음(.env 확인) — 챗봇은 예시 답변으로 동작'}`);
});
