# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A single-page static site (no build, no package manager, no tests): "GA4 Work Hub", a public-safe summary of a GA4/GTM conversion-tracking verification project. Deployed via GitHub Pages from `main` branch root → https://meimei2128-dev.github.io/seledi-landing/ (repo name is historical; the page originally was a "Seledi" shopping-proxy landing page, still recoverable from the first commit).

User-facing copy is Korean.

## Commands

```bash
python3 -m http.server 8000          # local preview at http://localhost:8000
node --check js/main.js              # JS syntax check (only automated check available)
git push origin main                 # deploys; Pages rebuild takes ~1–2 min
gh api repos/meimei2128-dev/seledi-landing/pages --jq .status   # build status
```

Headless visual check (Chrome's headless minimum viewport is 500px, so render 375px mobile inside an iframe):

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars \
  --virtual-time-budget=5000 --window-size=1440,9000 --screenshot=out.png http://localhost:8000/
```

## Architecture

- `index.html` — all sections, in order: nav → hero → channel strip → problem → approach (`#services`) → three feature rows (`#conversion`, `#utm`, `#tags`) → test flow (`#flow`) → channel status carousel (`#status`) → remaining tasks (`#tasks`, reuses pricing `.plan` cards) → FAQ (`#faq`) → dark band with UTM builder (`#builder`) → footer. Nav/footer anchors must match these ids.
- `css/style.css` — design tokens on `:root`, then base → components → responsive breakpoints (1079px / 860px / 600px) → `prefers-reduced-motion`. The "GA4 Work Hub additions" block at the end holds components added for the GA4 content (`.evt` rows, `.st` status pills, `.steps--4`, `.fail`, `.builder`); its own media queries live there too.
- `js/main.js` — one IIFE. Adds `.js` to `<html>` (CSS hides `.reveal` elements only when that class exists, then IntersectionObserver adds `.is-in`). Element ids it depends on: `navBurger`, `navLinks`, `reviewTrack`, `revPrev`, `revNext`, `toast`, `utmForm`, `utmChannel`, `utmBase`, `utmMonth`, `utmContent`, `utmOut`, `utmCopy`, `formMsg`. Renaming any of these in HTML breaks JS silently.
- Chatbot (`js/chatbot.js` + `css/chatbot.css`, loaded after `main.js`): self-contained IIFE that injects its own DOM (floating launcher + dialog) into `<body>`, so `index.html` only needs the `<link>`/`<script>`. `getAnswer(question)` first POSTs `{messages}` (last turns of `history`) to same-origin `api/chat`; on 404/405/501/503 or network error it switches for the session to `mockAnswer()` (keyword-length scoring over `KNOWLEDGE`, else `FALLBACK`). AI answers also get a related-section link via `matchKnowledge()`. Header label `.chat__mode` shows which mode is active. Messages are rendered with `textContent` (never `innerHTML`). `window.__chatbot` exposes `getAnswer`, `ask`, `open` for testing. Full-screen on ≤600px.
- `server.js` (local only; GitHub Pages can't run it): zero-dependency Node server. Serves only `index.html`, `css/`, `js/`, `assets/` (everything else 404 — this is what keeps `.env`/`server.js`/`.git` unreachable; keep the whitelist when adding folders). `POST /api/chat` → OpenAI-compatible `{BASE_URL}/chat/completions` with `SYSTEM_PROMPT` (public-safe page facts only; must follow the content constraints below). Config from `.env`: `DEEPSEEK_API_KEY`, `DEEPSEEK_BASE_URL`, `DEEPSEEK_MODEL`. The current key is an OpenRouter key (`sk-or-v1-…`), so BASE_URL is `https://openrouter.ai/api/v1` and model `deepseek/deepseek-v4-flash`; sending it to `api.deepseek.com` returns 401. V4 Flash is a reasoning model — with reasoning on, `content` can come back empty, so OpenRouter requests send `reasoning: { enabled: false }`. Limits: 20 req/min per IP, last 6 messages, 1000 chars each, 30s timeout. Never print the key; check it with length/prefix only.
- Run locally with AI: `node server.js` → http://localhost:8787 (`PORT` env overrides).
- UTM builder: the `CHANNELS` array in `js/main.js` is the channel→UTM standard table (`[label, source, medium, campaignPrefix, contentBase]`). Output: `utm_campaign={prefix}_{YYYYMM}`, `utm_content={contentBase}[_{slug(user input)}]`.

## Design rules (Notion-style system)

- Warm canvas `--canvas-soft` (#f6f5f4) with white cards; elevation = hairline border + layered faint `--shadow-1/2`, never heavy shadows.
- `--primary` blue (#0075de) is the only structural accent: CTAs and links only. Sticker colors (orange/teal/purple/pink/sky/green) are decorative only — icons, dots, status pills — never a CTA or structural fill.
- The dark `--secondary` indigo band appears exactly once (`.night`, the UTM builder).
- Radii: marketing CTAs pill (`--r-full`), utility buttons 8px, cards 12px, inputs 4px.
- Headlines 700 weight with negative tracking; body 400.

## Content constraints

Source content comes from an internal Google Sheet ("GA4 신청 완료 검증", tabs like 요약 / 진단 상세 기록 / GA4 전체 이벤트 점검 / 채널·UTM 기준). The site is public, so the user chose to exclude: session counts/shares/engagement rates, event totals, test application numbers (e.g. `P2611…`, `U2611…`, `T2611…`), internal page paths (`/mypage/…`, `*.do`), GTM version numbers, pixel IDs, individual content IDs, and the company domain. Keep it that way when updating content, and keep `<meta name="robots" content="noindex">`.
