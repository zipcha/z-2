# 02. 제타 DOM 파서

## 1. 명세

> 2026-12-03 확정. 낯선 용어는 `docs/glossary.md`.

이번 단위의 목표: **대화 iframe의 DOM을 읽어 메시지 목록 데이터로 바꾸는 순수 함수**와, 그것을 고정하는 **fixture 테스트**.
스파이크(`spike/extension/frame.js`)에서 시행착오로 알아낸 구조 규칙(`docs/zeta-map.md` 2절)을 테스트로 못 박는 단위다.
이후 단위(03 실시간 반영, 04 PiP)는 이 함수의 결과만 받아 쓴다.

### 결과 데이터 모양

```ts
// src/shared/message.ts — PiP 쪽도 같이 쓰므로 shared에 둔다
type Segment = { kind: 'speech' | 'action'; text: string };      // 대사 / 상황 묘사
type Block = { speaker: string | null; segments: Segment[] };    // speaker가 null이면 해설(≡)
type Message = {
  index: number;                         // data-index (순서와 누적의 기준)
  key: string;                           // data-key
  state: 'final' | 'pending' | 'local';  // message- / pending-user- / local-reply-
  role: 'user' | 'char';
  blocks: Block[];
};
```

### 수용 기준

| ID | 기준 | 확인 방법 |
|---|---|---|
| S2-1 | 제타 셀렉터와 상수(`SPEAKER_MAX_UP = 3` 등)가 `src/frame/zeta-map.ts` 한 곳에만 있고, `docs/zeta-map.md` 2절과 일치한다 | 코드 리뷰 |
| S2-2 | 내 메시지 행(`<p>` 없이 텍스트, `*...*`는 `<em>`)을 읽으면 `role: 'user'`이고 대사·묘사가 원래 순서대로 나온다 | fixture 테스트 |
| S2-3 | 캐릭터 응답(`<p>`와 `<p><em>`이 번갈아)을 읽으면 대사·묘사가 원래 순서대로 나온다 (FR-6) | fixture 테스트 |
| S2-4 | 한 행에 해설 블록 + 인물 말풍선 여러 개가 있으면 블록이 순서대로 나뉘고, 인물 블록에는 이름, 해설 블록에는 `null`이 붙는다 | fixture 테스트 |
| S2-5 | 스트리밍 중인 마지막 덩어리(`<p>` 없는 원문 `*...*`, 닫히지 않은 `*` 포함)도 대사·묘사로 나뉜다 | fixture 테스트 |
| S2-6 | 재생성 답변이 여러 슬라이드에 있으면 `.swiper-slide-active`만 읽는다 | fixture 테스트 |
| S2-7 | 목록 전체를 읽으면 `first-guide` 행은 빠지고, `data-index` 순으로 정렬되고, `state`가 키 접두사대로 정해진다 | fixture 테스트 |
| S2-8 | 실제 크롬의 제타 대화방에서 frame 스크립트가 파서를 돌려 **개수만** 로그로 남긴다 (예: `[z2] frame read {rows: 12, user: 6, char: 6, narration: 3}`) | 실제 크롬 (헬스체크 확장) |

### 정한 것

- **fixture는 손으로 쓴 가짜 HTML**이다. 실제 제타 DOM을 복사하지 않는다 (대화 내용을 저장소에 남기지 않는다는 원칙). 구조(태그, `data-*`, 클래스)만 실제와 같게 하고 텍스트는 "대사1", "묘사1" 같은 것을 쓴다
- 파서는 `Element`를 받아 데이터를 돌려주는 **순수 함수**다. 감시, 메시지 전송, 상태 저장을 하지 않는다
- 스파이크의 규칙을 그대로 옮기되, 이해 못 하는 줄은 옮기지 않는다 (스파이크 코드 = 참고용)
- 같은 화자의 연속 블록(스트리밍 중 덩어리)은 하나로 합친다 (스파이크와 같음)
- S2-8 로그에는 텍스트를 절대 넣지 않는다

### 범위 밖

- DOM 변화 감시(MutationObserver), 스트리밍 따라가기, 가상 스크롤 누적 (단위 03)
- 프레임 간 메시징, background (단위 03)
- PiP 화면 그리기 (단위 04)
- "대화 프로필" 행의 정체 (`zeta-map.md` 5절, 아직 모름. 파서는 해설로 읽을 가능성이 높고, 확인되면 별도로 다룬다)

## 2. 구현
- 커밋:
  - `52d5ea9` feat: 메시지 데이터 모양과 제타 셀렉터 모음(zeta-map.ts)
  - `0ac9596` feat: 본문 하나를 대사·상황 묘사 조각으로 나누는 parseSegments
  - `4333075` feat: 메시지 행 하나를 읽는 readRow (블록, 화자, 활성 슬라이드)
  - `88cff85` feat: 메시지 목록 전체를 읽는 readLog와 개수 요약 countMessages
  - `68f0302` feat: frame 스크립트가 제타 대화를 읽어 개수만 로그로 남긴다 (헬스체크)
- 파일

| 파일 | 하는 일 |
|---|---|
| `src/shared/message.ts` | `Segment`, `Block`, `Message` 타입 |
| `src/frame/zeta-map.ts` | 제타 셀렉터와 구조 상수 (여기에만 둔다) |
| `src/frame/parse.ts` | `parseSegments`(본문 → 조각) → `readRow`(행 → 메시지) → `readLog`(목록 → 메시지들), `countMessages`(개수 요약) |
| `src/frame/fixtures.ts` | 테스트용 가짜 제타 DOM을 만드는 함수 (구조만 실제와 같음) |
| `src/frame/index.ts` | 대화 iframe에서 한 번 읽고 개수만 로그 |

읽는 순서: `parseSegments`가 가장 안쪽이고, `readRow`가 그걸 블록마다 부르고, `readLog`가 그걸 행마다 부른다.

## 3. 자동 검증
- 테스트: `npm test` → Test Files 4 passed, Tests 23 passed
  - `parse.test.ts` 7개 (`parseSegments`), `read-row.test.ts` 7개 (`readRow`), `read-log.test.ts` 5개 (`readLog`, `countMessages`), 기존 `zeta-url.test.ts` 4개
- 타입: `npm run typecheck` → 오류 없음
- 빌드: `npm run build` → `dist/frame.js`, `dist/top.js`, `dist/manifest.json`
- **테스트가 실제로 잡아내는지 확인** (규칙을 일부러 깨뜨렸다가 되돌림)

| 깨뜨린 것 | 실패한 테스트 |
|---|---|
| `*` 안쪽을 묘사로 보지 않게 함 | S2-5 2개 |
| `SPEAKER_MAX_UP`을 3 → 2 | S2-2 ~ S2-6 5개 (화자 이름을 못 찾음) |
| 활성 슬라이드 대신 행 전체를 읽음 | S2-6 1개 |
| `data-index` 정렬을 뺌 | S2-7 2개 |

- 헬스체크 (S2-8): 은관님 크롬, 제타 대화방 새로고침 후 콘솔
  ```
  [z2] top {room: true}
  [z2] frame {path: '/v1/index.html'}
  [z2] frame read {rows: 3, user: 1, char: 2, narration: 2}
  ```
  - 구조 확인 스크립트(텍스트 없이 키·개수만)로 대조: 1번 행 인트로 해설(이름 0, 해설 1) / 2번 행 내 메시지 / 3번 행 블록 3개(이름 2 + 해설 1) → 개수 일치
  - 맨 위 해설 줄이 "안내 문구처럼 보이는데 대화에 포함되나?"를 은관님이 짚었다. 구조를 보니 `message-` 키와 메뉴 트리거가 있는 일반 메시지(인트로 해설)라서 **포함이 맞다**고 판단. swiper 없는 완성 행이라는 새 사실을 테스트로 고정 ("swiper 없이 완성된 인트로 해설 행도…")
  - Claude가 Claude in Chrome으로 직접 확인하려 했으나, 콘솔 읽기 도구가 iframe 로그를 읽지 못해 은관님이 확인 (`zeta-map.md` 3절 #15)

## 4. 근거와 결정
| 수용 기준 | 근거 |
|---|---|
| S2-1 | `src/frame/zeta-map.ts`에만 셀렉터·상수가 있다. `parse.ts`, `index.ts`는 이 파일에서 가져다 쓴다. `docs/zeta-map.md` 2절에 코드와의 대응을 적었다 |
| S2-2 | `read-row.test.ts` "내 메시지 행: role이 user이고…", `parse.test.ts` "내 메시지: <p> 없이…" |
| S2-3 | `read-row.test.ts` "캐릭터 응답 행…", `parse.test.ts` "캐릭터 응답…", "같은 종류라도 문단이 다르면…", "한 문단 안에…" |
| S2-4 | `read-row.test.ts` "해설 블록과 여러 인물 말풍선이 섞인 행…" |
| S2-5 | `read-row.test.ts` "생성 중인 행…", `parse.test.ts` "생성 중인 원문의 *...*", "닫히지 않은 * 뒤는…" |
| S2-6 | `read-row.test.ts` "재생성 답변이 여러 슬라이드에 있으면…" |
| S2-7 | `read-log.test.ts` "first-guide 행을 빼고…", "state를 키 접두사대로…" |
| S2-8 | `read-log.test.ts` "결과에 대화 텍스트가 들어가지 않는다" + 실제 크롬 로그 `{rows: 3, user: 1, char: 2, narration: 2}`, 구조 대조로 개수 일치 확인 |

- 결정:
  - **모르는 키 접두사 행은 건너뛴다 (`readRow` → `null`)**: 스파이크는 `state: 'other'`로 남겼지만, 명세의 `state`에는 `other`가 없다. 대화가 아닌 행이 PiP에 섞이는 것보다 빠지는 쪽이 안전하다고 봤다. 대안: `other` 상태 추가 → PiP가 그 상태를 알아야 해서 미룸. 근거: 지금까지 관찰된 접두사는 `message-`, `pending-user-`, `local-reply-`, `first-guide`뿐 (`zeta-map.md` "행 키의 변화")
  - **스파이크에서 옮기지 않은 줄**: "내 말풍선에 `.chat`이 없으면 말풍선 자체를 본문으로 본다"는 대체 규칙. 실제로 관찰된 적이 없는 경우라 근거가 없다. 디버그용 `found`, `skeleton`, `diag`, 메시지 단위 `speaker`, `paras`도 명세의 데이터 모양에 없어서 뺐다
  - **같은 종류는 같은 문단 안에서만 합친다**: 묘사 문단 두 개가 이어지면 조각 두 개로 남긴다. PiP에서 문단 경계를 살릴 수 있게 하려는 것 (스파이크와 같음)
  - **fixture는 `.html` 파일이 아니라 TS 함수**: `?raw` 가져오기를 쓰면 타입 설정이 늘어난다. 함수마다 "어느 단계에 이름이 있는지"를 주석으로 적어서 구조를 읽을 수 있게 했다
  - **헬스체크는 감시 없이 10초 동안 기다렸다가 한 번만 읽는다**: DOM 감시(MutationObserver)는 단위 03 범위다

## 5. 이해 확인

> `src/frame/parse.ts`를 열어 놓고 **코드를 보면서 자기 말로** 답한다. 답을 쓰면 Claude가 틀렸거나 빠진 부분만 짚는다.

### 질문과 내 답

1. **(왜)** `readRow`에서 읽는 범위는 `userBubble ?? row.querySelector(SEL.activeSlide) ?? row`다. 캐릭터 행에서 활성 슬라이드가 없어 **행 전체**를 읽는 경우는 실제로 언제 생기나? 오늘 확인한 것까지 **두 가지**.
   - A:

2. **(만약)** 제타가 화면을 바꿔서, 인물 말풍선과 바로 옆 해설 블록을 **둘만** 함께 감싸는 새 `div`가 `.chat`에서 **3단계 위**에 생겼다고 하자. 그 해설 블록의 `speakerOf`는 무엇을 돌려주나? 그 결과 헬스체크 로그의 숫자 중 무엇이 어떻게 달라지나?
   - A:

3. **(추적)** 내 메시지 본문이 `대사1 <em>묘사1</em> 대사2`일 때, `readLog`부터 시작해서 **어떤 함수들을 어떤 순서로** 거쳐 조각 3개(`speech`, `action`, `speech`)가 되나? `parseSegments` 안에서는 `<p>`가 없을 때 **무엇을 문단으로 보는지**도 함께.
   - A:

4. **(왜)** `parseSegments`의 `push` 안에 `last.paragraph === paragraph` 조건이 있다. 이 조건을 지우면 어떤 입력에서 결과가 달라지나? 그때 깨지는 테스트는?
   - A:

### 직접 수정
- 과제: 헬스체크 로그에 **상태별 개수**를 추가한다.
  1. `countMessages` 결과에 `final`, `pending`, `local` 개수를 더한다 (예: `{rows: 3, user: 1, char: 2, narration: 2, final: 3, pending: 0, local: 0}`)
  2. `read-log.test.ts`에서 기존 기대값을 고친다
  3. `sampleLog()`의 상태별 개수를 확인하는 테스트를 하나 추가한다
  4. `npm test` 통과하면 끝 (막히면 어디서 막혔는지만 말하기 → 그 부분만 힌트)
  - 쓸모: 단위 03에서 생성 중인 행이 언제 `local` → `final`로 바뀌는지 볼 때 쓴다
- 내가 한 변경:
- 막힌 곳과 배운 것:
