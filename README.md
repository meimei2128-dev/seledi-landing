# GA4 Work Hub

유입부터 신청 완료까지, GA4 전환 추적을 한 흐름으로 검증한 내용을 정리한 랜딩페이지입니다.

**배포 주소:** https://meimei2128-dev.github.io/seledi-landing/

## 페이지 구성

| 섹션 | 내용 |
|---|---|
| Hero | UTM 유입 → 서비스 신청 → GTM 완료 태그 → GA4 실시간 이벤트 검증 요약 |
| 문제 | 클릭을 완료로 집계, 기기별로 쪼개진 이벤트, 유입과 성과의 단절 |
| 접근 방식 | 신청 완료 이벤트 · 유입 채널·UTM 기준 · GTM 태그 정리 |
| 상세 | 서비스 5종 완료 이벤트 상태, 유입 유형별 UTM 적용, 태그 정리 현황 |
| 테스트 흐름 | 4단계 검증 절차와 실패 지점별 조치 |
| 채널별 현황 | 대표 유입 경로별 검증 상태 |
| 남은 과제 | 추적 링크 → 전환 검증, GTM 태그 전수 점검, 리드 보고서 연결 |
| 운영 원칙 | 이벤트·UTM 운영 판단 근거 (FAQ) |
| UTM 링크 생성기 | 채널을 고르면 표준 source·medium·campaign·content가 붙은 링크 생성·복사 |

## 실행

빌드 과정이 없는 정적 사이트입니다.

```bash
# 방법 1: 파일 바로 열기
open index.html

# 방법 2: 로컬 서버
python3 -m http.server 8000
# → http://localhost:8000
```

## 파일 구조

```
index.html        페이지 마크업 (모든 섹션)
css/style.css     디자인 토큰(:root 변수), 컴포넌트, 반응형
js/main.js        모바일 메뉴, 스크롤 등장 효과, FAQ, 캐러셀, UTM 링크 생성기
js/chatbot.js     AI 챗봇 위젯 (AI 우선, 없으면 예시 답변)
server.js         로컬 서버 + DeepSeek 프록시 (/api/chat)
.env.example      API 키 설정 템플릿 (.env는 커밋 금지)
css/chatbot.css   챗봇 스타일
assets/           파비콘
```

## 디자인

Notion 스타일 디자인 시스템을 바탕으로 합니다.

- 따뜻한 종이색 배경(`#f6f5f4`)에 흰 카드, 얇은 선과 아주 옅은 그림자
- 구조용 강조색은 파란색(`#0075de`) 하나만, 버튼과 링크에만 사용
- 보라·주황·청록 등 컬러는 아이콘·상태 표시 같은 장식에만 사용
- 어두운 남색 영역은 페이지에서 한 번(UTM 링크 생성기)만 사용
- 폰트: Pretendard(한글) + Inter(영문·숫자)
- 반응형: 1080px / 860px / 600px 기준으로 단계적으로 1열까지 접힘

## UTM 링크 생성기

`js/main.js`의 `CHANNELS` 배열이 채널·UTM 기준표입니다. 채널을 추가하거나 값을 바꾸려면 이 배열만 수정하면 됩니다.

```js
// [표시 이름, utm_source, utm_medium, campaign 접두어, utm_content 기본값]
['인스타그램 · 숏폼', 'instagram', 'social', 'instagram', 'instagram_shortform'],
```

생성 규칙: `utm_campaign = {접두어}_{YYYYMM}`, `utm_content = {기본값}_{입력한 콘텐츠 구분}`

## AI 챗봇 (DeepSeek V4 Flash)

오른쪽 아래 **AI에게 물어보기** 버튼을 누르면 GA4 도우미가 열립니다. 모바일에서는 전체 화면으로 열려요.

### 로컬에서 실제 AI로 실행

```bash
cp .env.example .env      # 처음 한 번
# .env 의 DEEPSEEK_API_KEY= 뒤에 키 붙여넣고 저장
node server.js            # → http://localhost:8787
```

- `server.js`는 사이트 파일을 제공하고, 챗봇 질문을 `/api/chat`으로 받아 DeepSeek V4 Flash(OpenRouter 경유)에 대신 물어봅니다. **API 키는 서버에만 있고 브라우저로 전달되지 않습니다.**
- 외부 패키지 설치가 필요 없습니다 (Node 18 이상).
- `.env`는 `.gitignore`로 GitHub에 올라가지 않습니다.

### 예시 답변 모드

서버가 없거나(GitHub Pages, `python3 -m http.server`) 키가 없으면 자동으로 `js/chatbot.js`의 `KNOWLEDGE` 키워드 매칭 예시 답변으로 동작합니다. 대화창 상단에 현재 모드가 표시됩니다.

- 답변 아래에는 관련 섹션으로 이동하는 링크가 붙습니다 (AI 답변에도 동일).
- AI의 답변 범위는 `server.js`의 `SYSTEM_PROMPT`(공개 가능한 페이지 내용만)로 정합니다.

## 공개 범위

이 페이지는 내부 검증 기록을 공개용으로 요약한 것입니다. 세션 수·참여율 등 수치, 테스트 신청번호, 내부 페이지 경로, GTM 버전, 픽셀 ID는 넣지 않았습니다. 검색엔진 노출을 막기 위해 `noindex`를 설정했습니다.

## 배포

`main` 브랜치 루트(`/`)를 GitHub Pages로 배포합니다. `main`에 push하면 1~2분 안에 반영됩니다.
