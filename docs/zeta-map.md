# zeta-map — 제타 웹 구조 기록 (기능 맵)

> 로렌 탄의 "기능 맵"에서 가져온 개념. 확장이 의존하는 제타 DOM 구조를 한곳에 기록한다.
> 셀렉터 코드(`zeta-map.ts`)를 바꿀 때는 이 문서도 같이 고친다.
> 대화 내용, 토큰, 사용자 ID는 절대 기록하지 않는다.

## 1. 프레임 구조

```
https://zeta-ai.io/{locale}/rooms/{roomId}        ← 최상위 프레임
└─ [data-sentry-component="WebviewChatRoom"]
   ├─ [data-sentry-component="GoogleAdBanner"]   ← 광고 (무시)
   └─ [data-sentry-component="SceneFrameCore"]
      └─ iframe[name^="zeta-scene-"]              ← origin: https://frame.pingpong.ai
         └─ 헤더, 메시지 목록, 입력창 (전부 iframe 안)
```

- 대화 iframe 속성: `sandbox="allow-scripts allow-same-origin"`, `allow="autoplay; clipboard-write; web-share"`. content script 주입에는 문제없음.
- **주의**: `iframe[name^="zeta-scene-warm-"]`(`frame.pingpong.ai/v1/warm.html`)도 같은 접두사로 존재한다. 대화 iframe은 `/v1/index.html`. iframe 쪽 스크립트는 `warm.html`에서 동작하지 않게 한다.
  - 2026-12-03 단위 01 확인: 대화방(`/ko/rooms/…`)과 홈(`/ko`) 어디에서도 warm iframe이 없었다(대화 iframe 하나뿐). 거르지 않은 빌드에서도 frame 로그는 한 줄. **항상 있는 게 아니라 어떤 조건에서만 생긴다.** 그 조건은 아직 모른다. 거르는 코드는 방어용으로 둔다.
- 무료 계정에는 보상형 광고 슬롯(`google_ads_iframe_…/zeta-ai_pc_more_chat_reward02_0`)이 최상위 프레임에 있다. 사용자 관찰로는 전송 후 광고 팝업이 뜬다. 응답 생성에 영향을 주는지는 미확인.

- 메시지와 입력창이 모두 **다른 출처(`frame.pingpong.ai`)의 iframe 안**에 있다.
- 따라서 content script는 두 개가 필요하다.
  - 최상위(`zeta-ai.io`): PIP 창 열기 (Document PiP는 최상위 프레임에서만 열 수 있을 가능성이 높음, 스파이크로 확인)
  - iframe(`frame.pingpong.ai`, `all_frames: true`): 메시지 읽기, 입력과 전송
  - 둘 사이 통신은 확장 메시징으로 한다 (출처가 달라 직접 접근 불가)

## 2. 셀렉터 (iframe 내부)

셀렉터 우선순위: `data-testid` > `role`/`name` 같은 의미 속성 > `data-*` > 클래스.
Tailwind 레이아웃 클래스(`flex`, `py-2` 등)는 쓰지 않는다.

**코드와의 대응**: 제품 코드가 쓰는 셀렉터와 상수는 `src/frame/zeta-map.ts`에만 있다 (단위 02, S2-1).
지금 코드에 있는 것: `SEL.log`, `SEL.row`, `SEL.userBubble`, `SEL.activeSlide`, `SEL.body`, `SEL.speaker`, `SEL.paragraph`(`p`),
`ACTION_TAG`(`EM`), `ACTION_MARK`(`*`), `SPEAKER_MAX_UP`(3), `KEY_PREFIXES`, `WARM_FRAME_SUFFIX`.
입력창·전송 버튼처럼 아래 표에만 있는 셀렉터는 그 기능을 만드는 단위(05)에서 코드로 옮긴다.

| 대상 | 셀렉터 | 안정성 | 비고 |
|---|---|---|---|
| 메시지 목록 (스크롤 영역) | `[role="log"]` | 높음 | `aria-label="Chat messages"`는 영어 고정으로 보이지만 언어 설정에 따라 바뀔 수 있어 쓰지 않음. `flex-col-reverse` |
| 메시지 하나 (가상 스크롤 행) | `[role="log"] [data-key]:not([data-key="first-guide"])` | 높음 | `data-index` = 순서. `data-key`는 상태에 따라 바뀜 (아래 "행 키의 변화") → **누적 기준은 `data-index`** |
| 안내 행 | `[data-key="first-guide"]` | 높음 | "답변은 모두 AI가 생성한 내용이에요" (미러링 제외) |
| 내 메시지 말풍선 | `.bg-bubble-user` | 중간 | 디자인 토큰 클래스. 레이아웃 클래스보다는 안정적 |
| 캐릭터 메시지 말풍선 | `.swiper-slide-active .message-context-menu-trigger` | 중간 | 캐릭터 응답은 swiper 안에 있음 (재생성한 답변들이 슬라이드). **현재 선택된 답변 = `.swiper-slide-active`** |
| 말풍선 본문 | `.chat` | 중간 | 캐릭터: 안의 `<p>`가 문단 단위. **내 메시지: `<p>` 없이 `.chat.whitespace-pre-wrap`에 텍스트가 바로 있음** (`*...*`는 내 메시지에서도 `<em>`으로 렌더링) |
| **상황 묘사** | `.chat p > em` | 중간 | 기울임, `text-white/70`. 원문 `*...*`가 `<em>`으로 렌더링된 것으로 보임 |
| **대사** | `.chat p` 중 `em`이 아닌 텍스트 | 중간 | 흰색 일반 텍스트 |
| 화자 이름 | 말풍선 위의 `span.caption1` | 낮음 | 캐릭터 이름, 내 이름 모두 같은 클래스 |
| 응답 생성 중 표시 | `[data-testid="message-loading"]` | 높음 | `data-paused` 속성이 있음. 평소에도 `data-paused="true"`로 떠 있으므로 **존재만으로 스트리밍 중이라고 판단할 수 없음** |
| 입력창 묶음 | `[data-testid="composer-input-box"]` | 높음 | |
| 입력창 | `textarea[name="message"]` | 높음 | `aria-label`/`placeholder`는 한국어라 언어마다 바뀜 → 쓰지 않음 |
| 전송 버튼 | `[data-testid="chat-send-button"]` | 높음 | |
| 별표 삽입 버튼 | `button[aria-label="Insert asterisk"]` | 중간 | 사용자도 `*...*`로 상황 묘사를 쓸 수 있음 |
| 헤더 (캐릭터/플롯 이름) | `[data-testid="chat-header-profile"]` | 높음 | |

### 블록: 해설과 여러 인물 (2026-12-03, 멀티 캐릭터 방에서 확인)

- 캐릭터 쪽 행 하나에 `.chat`이 여러 개 있을 수 있고, 각 `.chat`이 하나의 블록이다: **해설**(`≡` 아이콘, 말풍선 없음) 또는 **인물 말풍선**.
- 인물 말풍선: `.chat`에서 3단계 위 요소 안에 `span.caption1`(화자 이름)이 하나 있다. 내 메시지도 같은 구조.
- 해설: `.chat` 3단계 안에 이름이 없다. 내용은 `<p><em>`. 색상 클래스(`text-gray-200` vs `text-white`)로도 구분되지만 쉽게 바뀌므로 쓰지 않는다.
- 해설 블록 구조 (2026-12-03, 인트로 해설 행에서 확인): `.chat`(`text-gray-200`) → `div.flex-col`(1) → 메뉴가 붙는 상자 `div.rounded-12.message-context-menu-trigger`(2, 앞에 `≡` svg) → `div.flex-row`(3). 묘사 `<em>`은 `text-white/60`.
- **인트로 해설 행**: 대화방 맨 위(`first-guide` 다음)에 제작자가 에피소드 시작 장면에 넣은 해설 줄이 **swiper 없이** 일반 `message-` 행으로 나온다. 메뉴 트리거가 있는 진짜 메시지라서 대화의 일부로 본다 (내용이 유저에게 건네는 안내처럼 보여도 구조로는 구분할 수 없다).
- 판별 규칙: 위로 최대 3단계 올라가며 `span.caption1`이 정확히 하나인 요소를 만나면 그 이름, 아니면 해설. **3단계라는 깊이는 DOM 변경에 취약** → 제품 코드에서는 `zeta-map.ts`의 상수로 둔다.

### 행 키의 변화 (2026-12-03 스파이크로 확인)

| 시점 | 내 메시지 행 | 캐릭터 응답 행 |
|---|---|---|
| 전송 직후 ~ 생성 중 | `pending-user-{id}` | `local-reply-{n}` (n은 페이지 로드 이후 1부터) |
| 생성 완료 직후 | `message-MESSAGE-{숫자}-{접미사}` | `local-reply-{n}` 그대로 |
| 새로고침 후 | `message-MESSAGE-…` | `message-MESSAGE-…` |

### 스트리밍 중 본문 구조

- 한 응답 안에 `.chat`이 **여러 개**(덩어리) 생긴다. 끝난 덩어리는 `<p>`/`<em>`으로 렌더링되고, 생성 중인 마지막 덩어리는 `<p>` 없이 원문 텍스트(`*...*` 그대로)로 늘어난다.
- 생성이 끝나면 응답 전체가 `.swiper-slide-active` 안으로 들어간다.
- `[data-testid="message-loading"]`은 평소에도 `data-paused="true"`로 존재한다. 스트리밍 판단은 `local-reply-` 행의 글자 수 변화로 한다.
- 생성 중 원문의 문단 경계와 완료 후 `<p>` 경계가 다를 수 있다 (생성 중 한 덩어리였던 묘사가 완료 후 두 문단으로 나뉨). 완료 후 다시 읽으면 원본과 같아진다.

## 3. 확인된 사실

| # | 사실 | 근거 | 확인일 |
|---|---|---|---|
| 1 | 대화방 URL은 `/{locale}/rooms/{roomId}` 형태 | 페이지 소스 | 2026-12-02 |
| 2 | Next.js + React 앱이고, 클래스는 Tailwind 유틸리티 | 페이지 소스 | 2026-12-02 |
| 3 | 최상위 프레임에는 `data-sentry-component`, iframe 안에는 `data-testid`가 붙어 있음 | 렌더링된 DOM | 2026-12-02 |
| 4 | 메시지 영역은 `frame.pingpong.ai` iframe 안에 있음 | iframe 내부 `location.origin` | 2026-12-02 |
| 5 | 메시지 목록은 가상 스크롤 (`data-index`, `data-key`, `absolute`, `translate3d`). 화면 근처 메시지만 DOM에 존재 | iframe 내부 DOM | 2026-12-02 |
| 6 | 캐릭터 응답 한 개 안에서 상황 묘사(`<p><em>`)와 대사(`<p>`)가 문단 단위로 번갈아 나옴 | iframe 내부 DOM | 2026-12-02 |
| 7 | 캐릭터 응답은 swiper로 감싸져 있고, 재생성 답변이 옆 슬라이드로 붙음 | iframe 내부 DOM | 2026-12-02 |
| 8 | 응답은 스트리밍되며, 스트리밍 중에는 일부 동작이 제한됨 | 다국어 문구 | 2026-12-02 |
| 9 | 입력창 근처에 크기 1px, 투명한 `input[type=text]`가 여러 개 있음 (포커스 관리용으로 추정, 무시) | iframe 내부 DOM | 2026-12-02 |
| 10 | iframe content script 주입, background 중계 메시징, content script에서 Document PiP 열기 모두 동작 | 스파이크 확장 (`spike/extension`) | 2026-12-03 |
| 11 | `textarea[name="message"]`에 네이티브 setter로 값 넣고 `input` 이벤트 → 전송 버튼 클릭으로 전송됨 | 스파이크 확장 | 2026-12-03 |
| 12 | 전송 직후 내 메시지는 `pending-user-` 행으로 바로 나타나고, 응답은 약 1.5초 뒤 `local-reply-` 행에서 시작해 약 12초 동안 스트리밍됨 (제타패스 계정) | 스파이크 진단 | 2026-12-03 |
| 13 | 스파이크 PIP가 스트리밍을 0.5초 단위로 따라가고, 완료 약 1.5초 뒤 "입력 중" 표시가 꺼짐 | 스파이크 PIP 기록 | 2026-12-03 |
| 14 | 완성된 캐릭터 쪽 행이라도 swiper가 없을 수 있다 (인트로 해설 행). 이때는 행 전체가 읽는 범위 | 단위 02 헬스체크 구조 확인 | 2026-12-03 |
| 15 | Claude in Chrome의 콘솔 읽기는 최상위 도메인 로그만 가져온다. `frame.pingpong.ai` iframe의 로그는 읽지 못한다 | 단위 02 헬스체크 시도 | 2026-12-03 |

## 4. 리스크

- **웹 사용 제한**: "You've reached the limit for using the web version" 문구가 존재함. 무료 사용자는 웹에서 대화가 막힐 수 있음.
- **React 입력창**: `textarea.value = ...`만으로는 React 상태가 바뀌지 않을 수 있음. 네이티브 setter로 값을 넣고 `input` 이벤트를 발생시켜야 할 가능성이 높음 (스파이크로 확인).
- **가상 스크롤**: 위로 스크롤하면 아래 메시지가 DOM에서 사라짐 → PIP 쪽에서 `data-key` 기준으로 누적 저장해야 함.
- **swiper 슬라이드 변경**: 사용자가 다른 답변으로 넘기면 `swiper-slide-active`가 바뀜 → 같은 `data-key` 안의 내용 변경으로 감지해야 함.

- **탭 숨김 시 렌더링 중단**: 제타 탭이 최소화되면 캐릭터 응답이 DOM에 그려지지 않는다 (내 메시지는 반영됨). 창을 다시 띄우면 한꺼번에 나타난다. MAIN world에서 `document.visibilityState`/`hidden`을 고정하고, rAF가 100ms 안에 안 불리면 **Web Worker 시계**로 대신 실행하면 해결됨 (5분 이상 최소화에서도 확인). `setTimeout`으로 대신 실행하면 5분 뒤 크롬의 강한 타이머 억제에 걸려 멈춘다. 페이지 동작을 바꾸는 조치라 제타 업데이트에 따라 깨질 수 있다.

## 5. 아직 모르는 것

- [x] 스트리밍 중에 `.chat` 안의 `<p>`가 어떤 식으로 늘어나는지 → 2절 "스트리밍 중 본문 구조"
- [ ] `data-index`가 시간 순서와 항상 일치하는지 (재생성, 메시지 삭제 시 포함)
- [ ] 무료 계정에서 전송 후 뜨는 광고 팝업이 응답 생성을 막는지
- [x] 캐릭터가 여러 명인 플롯에서 화자 이름 표시 방식 → 2절 "블록: 해설과 여러 인물"
- [ ] 사용자가 말한 "대화 프로필" 행이 해설 블록과 같은 것인지
- [ ] 탭 숨김 시 렌더링 중단의 원인이 Page Visibility API인지 rAF 중단인지
