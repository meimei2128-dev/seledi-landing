/* GA4 Work Hub — AI 챗봇
 * getAnswer()는 먼저 같은 출처의 /api/chat (server.js → DeepSeek)에 묻고,
 * 서버가 없거나(GitHub Pages) API 키가 없으면 KNOWLEDGE 키워드 매칭 예시 답변으로 전환합니다.
 * 반환 형태: { text, link? }  — link는 KNOWLEDGE 매칭으로 붙는 관련 섹션 링크.
 */
(() => {
  const KNOWLEDGE = [
    {
      keys: ['전환', '완료', '접수', '신청', '이벤트', 'complete', '클릭'],
      text: '버튼 클릭이 아니라 신청서가 실제로 저장되고 신청번호가 생긴 “접수 성공” 시점을 전환으로 봐요. 서비스 5종(구매대행 Pro·Lite, 단가조사, 배송대행, 시장조사단) 모두 완료 이벤트 검증을 마쳤어요.',
      link: { href: '#conversion', label: '신청 완료 이벤트 보기' },
    },
    {
      keys: ['pc', '모바일', '기기', 'device', '디바이스'],
      text: 'PC·모바일 이벤트는 나누지 않아요. 같은 행동은 이벤트 하나로 보내고, 기기별 성과는 GA4의 device category로 나눠서 봐요.',
      link: { href: '#faq', label: '운영 원칙 보기' },
    },
    {
      keys: ['utm', '링크', '추적', 'source', 'medium', 'campaign', '캠페인', '파라미터'],
      text: '블로그·지식인·SNS·광고처럼 우리가 직접 배포하는 홈페이지 링크에만 표준 UTM을 붙여요. 아래 UTM 링크 생성기에서 채널을 고르면 source·medium·campaign이 자동으로 채워져요.',
      link: { href: '#builder', label: 'UTM 링크 만들기' },
    },
    {
      keys: ['자연검색', 'organic', 'ai', 'chatgpt', '검색', 'referral', '자동'],
      text: '자연검색·AI 추천·외부 referral에는 UTM을 붙이지 않아요. 자동으로 수집되는 원본 source/medium이 가장 정확해서, 값은 그대로 두고 분석할 때 그룹으로만 묶어요.',
      link: { href: '#utm', label: 'UTM 기준 보기' },
    },
    {
      keys: ['google', '구글', 'ads', 'gclid', '광고', 'cpc'],
      text: 'Google Ads는 자동 태깅(gclid)을 우선으로 써요. 네이버 검색광고는 UTM을 직접 붙이고, 새 링크부터 naver / cpc로 통일하고 있어요.',
      link: { href: '#utm', label: 'UTM 기준 보기' },
    },
    {
      keys: ['gtm', '태그', 'tag', '트리거', '채널톡', '픽셀', '삭제'],
      text: '종료된 서비스 태그와 기기별 레거시 태그는 삭제하고, 남은 태그는 트리거 조건·중복 실행·GA4 전송 여부를 하나씩 점검해서 정상 / 수정 / 중단으로 분류하고 있어요.',
      link: { href: '#tags', label: '태그 정리 현황 보기' },
    },
    {
      keys: ['테스트', '검증', '방법', '절차', '순서', 'tag assistant', 'debugview'],
      text: '① 고유 UTM 테스트 링크 준비 → ② Tag Assistant로 최초 page_view와 UTM 확인 → ③ 같은 세션에서 실제 신청 → ④ 완료 태그 1회 실행과 GA4 실시간 수신을 대조해 기록해요.',
      link: { href: '#flow', label: '테스트 흐름 보기' },
    },
    {
      keys: ['채널', '현황', '인스타', 'instagram', '파워링크', '파워콘텐츠', '디스플레이', '블로그', '유튜브', 'youtube'],
      text: 'Google 디스플레이, 네이버 파워링크, 네이버 파워콘텐츠, Instagram 숏폼은 대표 경로 종단 검증을 마쳤어요. 블로그·지식인·YouTube는 진행 예정이고, Google 검색광고는 캠페인 일시중지로 보류 중이에요.',
      link: { href: '#status', label: '채널별 현황 보기' },
    },
    {
      keys: ['과제', '남은', '다음', '할일', '계획', 'todo', '진행'],
      text: '지금 남은 과제는 두 가지예요. ① 추적 링크로 들어온 사용자가 가입·신청까지 같은 경로로 이어지는지 검증, ② 기존 GTM 태그 전수 재점검. 이후 신청 완료 이벤트를 리드 보고서와 연결할 예정이에요.',
      link: { href: '#tasks', label: '남은 과제 보기' },
    },
    {
      keys: ['회원가입', '가입', '로그인', 'login', 'sign', '네이버', '카카오'],
      text: '회원가입은 성공을 구분할 고유 주소나 화면 신호가 없어서, 폼 제출은 “가입 시도”로 분류했어요. 가입·로그인 성공은 서버 응답 직후 dataLayer 신호를 받도록 개발 연동이 필요해요. 로그인은 일반·네이버·카카오를 method 값으로 구분해요.',
      link: { href: '#faq', label: '운영 원칙 보기' },
    },
    {
      keys: ['리드', 'lead', '보고서', '0건', '성과', '지표'],
      text: '세션 수만 보지 않고 참여 세션·평균 참여시간·서비스 신청 주요 이벤트를 함께 봐요. 리드 보고서는 아직 신청 완료 이벤트와 연결되지 않아서, 연결 기준을 검토하는 게 후속 과제예요.',
      link: { href: '#tasks', label: '남은 과제 보기' },
    },
    {
      keys: ['로고', '사라', '주소창'],
      text: '로고를 눌러 주소창의 UTM이 사라져도 괜찮아요. 최초 page_view에서 유입값이 이미 수집된 뒤의 내부 이동이라 세션의 유입 정보는 유지돼요.',
      link: { href: '#faq', label: '운영 원칙 보기' },
    },
    {
      keys: ['안녕', '하이', 'hello', '반가'],
      text: '안녕하세요! GA4 전환 추적, UTM 기준, GTM 태그 정리, 테스트 방법에 대해 물어보세요.',
    },
  ];

  const FALLBACK = {
    text: '아직 그 질문에는 답을 준비하지 못했어요. 전환 이벤트, UTM 링크, GTM 태그, 테스트 방법, 채널별 현황 중에서 물어봐 주시면 바로 알려드릴게요.',
  };

  const SUGGESTIONS = ['전환은 어떻게 세나요?', 'UTM은 언제 붙이나요?', '테스트 방법 알려줘', '남은 과제는?'];

  const normalize = (s) => s.toLowerCase().replace(/\s+/g, '');

  /** 키워드 매칭: 가장 관련 있는 KNOWLEDGE 항목 (없으면 null) */
  function matchKnowledge(question) {
    const q = normalize(question);
    let best = null;
    let bestScore = 0;
    for (const item of KNOWLEDGE) {
      // 길고 구체적인 키워드일수록 가중치를 높게 (예: '인스타' > '검증')
      const score = item.keys.reduce((n, k) => n + (q.includes(normalize(k)) ? normalize(k).length : 0), 0);
      if (score > bestScore) { best = item; bestScore = score; }
    }
    return best;
  }

  /** 예시 답변 (서버·API 키가 없을 때) */
  async function mockAnswer(question) {
    await new Promise((r) => setTimeout(r, 500 + Math.random() * 500)); // 생각하는 시간 흉내
    return matchKnowledge(question) || FALLBACK;
  }

  /* 실제 AI: 같은 출처의 /api/chat (server.js → DeepSeek). 없으면 예시 답변으로 전환. */
  const history = [];          // [{ role: 'user'|'assistant', content }]
  let aiAvailable = null;      // null=미확인, true/false
  let onModeChange = () => {};

  async function getAnswer(question) {
    if (aiAvailable !== false && location.protocol.startsWith('http')) {
      try {
        const r = await fetch('api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: [...history, { role: 'user', content: question }] }),
        });
        if (r.ok) {
          const { text } = await r.json();
          history.push({ role: 'user', content: question }, { role: 'assistant', content: text });
          if (history.length > 12) history.splice(0, history.length - 12);
          if (aiAvailable !== true) { aiAvailable = true; onModeChange(true); }
          const related = matchKnowledge(question);
          return { text, link: related && related.link };
        }
        // 서버가 없거나(404/405) 키가 없으면(503) 이번 세션은 예시 답변으로 고정
        if ([404, 405, 501, 503].includes(r.status)) { aiAvailable = false; onModeChange(false); }
        else return { text: r.status === 429 ? '질문이 너무 많아요. 잠시 후 다시 물어봐 주세요.' : 'AI 답변을 가져오지 못했어요. 잠시 후 다시 시도해 주세요.' };
      } catch {
        aiAvailable = false; onModeChange(false);
      }
    }
    return mockAnswer(question);
  }

  /* ---------- UI ---------- */
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  const root = el('div', 'chat');
  root.innerHTML = `
    <button class="chat__launcher" type="button" aria-expanded="false" aria-controls="chatPanel">
      <span class="chat__launcher-icon" aria-hidden="true">💬</span><span class="chat__launcher-label">AI에게 물어보기</span>
    </button>
    <section class="chat__panel" id="chatPanel" role="dialog" aria-modal="false" aria-labelledby="chatTitle" hidden>
      <header class="chat__head">
        <span class="chat__avatar" aria-hidden="true">G</span>
        <div class="chat__title"><b id="chatTitle">GA4 도우미</b><small class="chat__mode">무엇이든 물어보세요</small></div>
        <button class="chat__close" type="button" aria-label="챗봇 닫기">✕</button>
      </header>
      <div class="chat__log" role="log" aria-live="polite"></div>
      <div class="chat__chips"></div>
      <form class="chat__form">
        <label class="sr-only" for="chatInput">질문 입력</label>
        <input id="chatInput" type="text" autocomplete="off" maxlength="300" placeholder="궁금한 점을 입력하세요" />
        <button type="submit" class="chat__send" aria-label="보내기">↑</button>
      </form>
    </section>`;
  document.body.appendChild(root);

  const launcher = root.querySelector('.chat__launcher');
  const panel = root.querySelector('.chat__panel');
  const log = root.querySelector('.chat__log');
  const chips = root.querySelector('.chat__chips');
  const form = root.querySelector('.chat__form');
  const input = root.querySelector('#chatInput');
  const sendBtn = root.querySelector('.chat__send');
  let busy = false;
  let greeted = false;
  const modeLabel = root.querySelector('.chat__mode');
  onModeChange = (ai) => { modeLabel.textContent = ai ? 'DeepSeek AI가 답변 중' : '예시 답변으로 응답 중'; };

  const scrollDown = () => { log.scrollTop = log.scrollHeight; };

  function addMessage(role, text, link) {
    const msg = el('div', `chat__msg chat__msg--${role}`);
    msg.appendChild(el('p', null, text));
    if (link) {
      const a = el('a', 'chat__link', `${link.label} →`);
      a.href = link.href;
      a.addEventListener('click', () => { if (window.matchMedia('(max-width: 600px)').matches) setOpen(false); });
      msg.appendChild(a);
    }
    log.appendChild(msg);
    scrollDown();
    return msg;
  }

  function showTyping() {
    const t = el('div', 'chat__msg chat__msg--bot chat__typing');
    t.setAttribute('aria-label', '답변 작성 중');
    t.innerHTML = '<span></span><span></span><span></span>';
    log.appendChild(t);
    scrollDown();
    return t;
  }

  async function ask(question) {
    const q = question.trim();
    if (!q || busy) return;
    busy = true;
    sendBtn.disabled = true;
    chips.hidden = true;
    addMessage('user', q);
    input.value = '';
    const typing = showTyping();
    try {
      const { text, link } = await getAnswer(q);
      typing.remove();
      addMessage('bot', text, link);
    } catch {
      typing.remove();
      addMessage('bot', '답변을 가져오지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      busy = false;
      sendBtn.disabled = false;
      input.focus();
    }
  }

  function setOpen(open) {
    panel.hidden = !open;
    root.classList.toggle('is-open', open);
    launcher.setAttribute('aria-expanded', String(open));
    if (open) {
      if (!greeted) {
        greeted = true;
        addMessage('bot', '안녕하세요! GA4 Work Hub 도우미예요. 전환 추적, UTM, GTM 태그에 대해 무엇이든 물어보세요.');
      }
      input.focus();
    } else {
      launcher.focus();
    }
  }

  SUGGESTIONS.forEach((s) => {
    const b = el('button', 'chat__chip', s);
    b.type = 'button';
    b.addEventListener('click', () => ask(s));
    chips.appendChild(b);
  });

  launcher.addEventListener('click', () => setOpen(panel.hidden));
  root.querySelector('.chat__close').addEventListener('click', () => setOpen(false));
  form.addEventListener('submit', (e) => { e.preventDefault(); ask(input.value); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) setOpen(false); });

  // 테스트·디버깅용
  window.__chatbot = { getAnswer, ask, open: () => setOpen(true) };
})();
