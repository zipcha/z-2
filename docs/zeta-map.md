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

- 메시지와 입력창이 모두 **다른 출처(`frame.pingpong.ai`)의 iframe 안**에 있다.
- 따라서 content script는 두 개가 필요하다.
  - 최상위(`zeta-ai.io`): PIP 창 열기 (Document PiP는 최상위 프레임에서만 열 수 있을 가능성이 높음, 스파이크로 확인)
  - iframe(`frame.pingpong.ai`, `all_frames: true`): 메시지 읽기, 입력과 전송
  - 둘 사이 통신은 확장 메시징으로 한다 (출처가 달라 직접 접근 불가)

## 2. 셀렉터 (iframe 내부)

셀렉터 우선순위: `data-testid` > `role`/`name` 같은 의미 속성 > `data-*` > 클래스.
Tailwind 레이아웃 클래스(`flex`, `py-2` 등)는 쓰지 않는다.

| 대상 | 셀렉터 | 안정성 | 비고 |
|---|---|---|---|
| 메시지 목록 (스크롤 영역) | `[role="log"]` | 높음 | `aria-label="Chat messages"`는 영어 고정으로 보이지만 언어 설정에 따라 바뀔 수 있어 쓰지 않음. `flex-col-reverse` |
| 메시지 하나 (가상 스크롤 행) | `[data-key^="message-"]` | 높음 | `data-key` = 메시지 고유 키 (`message-MESSAGE-{숫자}-{접미사}`), `data-index` = 순서 |
| 안내 행 | `[data-key="first-guide"]` | 높음 | "답변은 모두 AI가 생성한 내용이에요" (미러링 제외) |
| 내 메시지 말풍선 | `.bg-bubble-user` | 중간 | 디자인 토큰 클래스. 레이아웃 클래스보다는 안정적 |
| 캐릭터 메시지 말풍선 | `.swiper-slide-active .message-context-menu-trigger` | 중간 | 캐릭터 응답은 swiper 안에 있음 (재생성한 답변들이 슬라이드). **현재 선택된 답변 = `.swiper-slide-active`** |
| 말풍선 본문 | `.chat` | 중간 | 안의 `<p>`가 문단 단위 |
| **상황 묘사** | `.chat p > em` | 중간 | 기울임, `text-white/70`. 원문 `*...*`가 `<em>`으로 렌더링된 것으로 보임 |
| **대사** | `.chat p` 중 `em`이 아닌 텍스트 | 중간 | 흰색 일반 텍스트 |
| 화자 이름 | 말풍선 위의 `span.caption1` | 낮음 | 캐릭터 이름, 내 이름 모두 같은 클래스 |
| 응답 생성 중 표시 | `[data-testid="message-loading"]` | 높음 | `data-paused` 속성이 있음. 스트리밍 감지에 쓸 수 있는지 확인 필요 |
| 입력창 묶음 | `[data-testid="composer-input-box"]` | 높음 | |
| 입력창 | `textarea[name="message"]` | 높음 | `aria-label`/`placeholder`는 한국어라 언어마다 바뀜 → 쓰지 않음 |
| 전송 버튼 | `[data-testid="chat-send-button"]` | 높음 | |
| 별표 삽입 버튼 | `button[aria-label="Insert asterisk"]` | 중간 | 사용자도 `*...*`로 상황 묘사를 쓸 수 있음 |
| 헤더 (캐릭터/플롯 이름) | `[data-testid="chat-header-profile"]` | 높음 | |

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

## 4. 리스크

- **웹 사용 제한**: "You've reached the limit for using the web version" 문구가 존재함. 무료 사용자는 웹에서 대화가 막힐 수 있음.
- **React 입력창**: `textarea.value = ...`만으로는 React 상태가 바뀌지 않을 수 있음. 네이티브 setter로 값을 넣고 `input` 이벤트를 발생시켜야 할 가능성이 높음 (스파이크로 확인).
- **가상 스크롤**: 위로 스크롤하면 아래 메시지가 DOM에서 사라짐 → PIP 쪽에서 `data-key` 기준으로 누적 저장해야 함.
- **swiper 슬라이드 변경**: 사용자가 다른 답변으로 넘기면 `swiper-slide-active`가 바뀜 → 같은 `data-key` 안의 내용 변경으로 감지해야 함.

## 5. 아직 모르는 것

- [ ] 스트리밍 중에 `.chat` 안의 `<p>`가 어떤 식으로 늘어나는지 (글자 단위 갱신인지, 문단 단위 추가인지)
- [ ] `data-index`가 시간 순서와 항상 일치하는지
- [ ] 캐릭터가 여러 명인 플롯에서 화자 이름 표시 방식
