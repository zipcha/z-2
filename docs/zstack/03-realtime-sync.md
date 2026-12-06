# 03. 실시간 반영

## 1. 명세

> 2026-12-06 확정 (2026-12-05 초안). 낯선 용어는 `docs/glossary.md`.

이번 단위의 목표: **제타 대화가 바뀔 때마다 그 결과가 최상위 프레임(top)까지 실시간으로 전달되고, top이 대화 전체를 모아 두는 것.**
PiP 창(단위 04)은 이 모아 둔 목록을 그리기만 하면 되게 만든다.

```
[frame.pingpong.ai iframe]                 [background]               [zeta-ai.io 최상위]
DOM 변화 감시 → readLog(02) → 스냅샷 보냄  →  top으로 중계(전달)  →  저장소에 data-index별로 모음
```

왜 이렇게 세 군데를 거치나: 대화는 iframe 안에 있고 PiP는 최상위 프레임에서 열린다 (`zeta-map.md` 1절).
출처가 다른 두 프레임은 서로 직접 말할 수 없어서, 확장의 background가 가운데서 전달한다 (스파이크로 동작 확인, 3절 #10).

### 주고받는 메시지 모양

```ts
// src/shared/protocol.ts — frame, background, top이 같이 쓴다
type FrameSnapshot = { type: 'z2:frame:snapshot'; messages: Message[] }; // 지금 DOM에 있는 행 전부 (02의 Message)
```

### 수용 기준

| ID | 기준 | 확인 방법 |
|---|---|---|
| S3-1 | frame: 메시지 목록의 DOM이 바뀌면 짧은 간격(50ms) 안의 변화를 **모아서 한 번** 다시 읽고 스냅샷을 보낸다. 내용이 지난번과 같으면 보내지 않는다 | fixture 테스트 (가짜 시계) |
| S3-2 | background: frame에서 온 `z2:frame:*` 메시지를 **같은 탭의 최상위 프레임에만** 전달한다. 다른 모양의 메시지는 무시한다 | 단위 테스트 (전달 규칙 함수) + 실제 크롬 |
| S3-3 | top 저장소: 메시지를 `data-index`별로 모은다. 같은 칸의 키가 바뀌어도(`pending-user-` → `message-`) **중복 없이 새 내용으로 바뀐다** | 단위 테스트 |
| S3-4 | top 저장소: 스냅샷에서 사라진 행(가상 스크롤로 화면 밖에 나간 행)은 **지우지 않고 남긴다**. 대화방이 바뀌면 전부 비운다 | 단위 테스트 |
| S3-5 | 실제 크롬에서 메시지를 보내면, top 콘솔의 개수 로그가 `pending` → `final`(내 메시지), `local` 1개 등장 → 글자 수 증가 → 멈춤(캐릭터 응답) 순서로 바뀐다. **로그에는 개수와 글자 수만** 남긴다 | 실제 크롬. top 로그라서 **Claude in Chrome으로 Claude가 직접 읽을 수 있다** (02의 한계 #15 해결) |

S3-5 예시:
```
[z2] top sync {rows: 4, user: 2, char: 2, narration: 1, final: 3, pending: 1, local: 0, chars: 812}
[z2] top sync {rows: 5, ..., final: 4, pending: 0, local: 1, chars: 840}
[z2] top sync {rows: 5, ..., final: 4, pending: 0, local: 1, chars: 1203}
```

### 정한 것

- **감시는 frame, 모으기는 top**: frame은 "지금 보이는 것"만 보내고 기억하지 않는다. 기억(누적)은 PiP를 여는 top이 한다 (스파이크와 같음)
- **매번 목록 전체를 보낸다** (바뀐 행만 골라 보내지 않음): 화면 근처 행은 10~20개라 충분히 작다. 무엇이 바뀌었는지 계산하는 코드가 없어져서 읽기 쉽다
- **`data-index` 기준으로 모은다** (`data-key` 아님): 키는 전송 중 → 완료 → 새로고침 사이에 바뀌지만 칸 번호는 그대로다 (`zeta-map.md` "행 키의 변화")
- **감시 범위는 `body` 전체**: 제타가 목록 요소(`[role="log"]`)를 통째로 바꿔 끼울 수 있어서, 스파이크처럼 `body`를 보고 매번 목록을 다시 찾는다
- **메시지 보내기 방향(top → frame)은 만들지 않는다**: 단위 05에서 필요할 때 추가
- 대화 내용은 확장 내부 메시지로만 오가고, 로그·저장소(디스크)에는 남기지 않는다. top 저장소는 **메모리에만** 있다
- 저장소와 전달 규칙은 크롬 API 없이 테스트할 수 있는 **순수 함수**로 만들고, 크롬 API를 부르는 코드는 각 진입점(`index.ts`, `background.ts`)에 얇게 둔다

### 범위 밖

- PiP 창 열기와 그리기 (04)
- PiP에서 보내기, top → frame 명령 (05)
- 제타 탭 최소화 시 렌더링 멈춤 대응 (06)
- "입력 중…" 표시와 생성 완료 판단 (04에서 화면에 필요할 때. 스파이크는 글자 수가 1.5초 동안 안 바뀌면 완료로 봤다)
- **재생성·삭제로 칸이 줄어드는 경우**: 저장소는 사라진 행을 남기므로, 메시지를 지우면 PiP에 남을 수 있다. `zeta-map.md` 5절 "`data-index`가 항상 시간 순서와 맞는지"와 함께 리스크로 적어 두고 이번엔 다루지 않는다
- 위로 스크롤해서 예전 대화를 불러오는 것 (사용자가 제타 화면에서 스크롤하면 그만큼 모인다)

### 이해 확인에서 해 볼 것: 고장 찾기 (03에서만 시험)

면접의 "의도대로 동작하지 않으면 원인을 찾아 고친다"를 연습하기 위해, 질문 + 직접 수정에 더해 **고장 찾기**를 한 번 해 본다.
Claude가 어디를 고쳤는지 말하지 않고 코드 한 군데를 망가뜨리면, 은관님이 테스트 실패·콘솔 로그·DevTools로 원인을 찾아 고친다.
2026-12-06 결정: **03에서만 시험**해 보고, 효과가 있으면 `docs/zstack.md`의 기본 단계로 넣는다.

## 2. 구현
- 커밋:
  - `afb3307` feat: 스냅샷 메시지 모양(protocol)과 data-index별로 모으는 top 저장소
  - `cbd2194` feat: iframe의 스냅샷을 최상위 프레임으로 넘기는 background
  - `796e3ac` feat: 제타 화면이 바뀌면 다시 읽어서 알려 주는 watchMessages
  - `51e3722` refactor: countMessages를 shared/count.ts로 옮기고 글자 수 countChars 추가
  - `aee0b2b` feat: frame은 화면이 바뀔 때마다 스냅샷을 보내고, top은 모아서 개수를 로그로 남긴다
  - `2bbc898` fix: 로그의 객체를 JSON 글자로 찍는다
- 파일 (메시지가 흘러가는 순서)

| 파일 | 하는 일 |
|---|---|
| `src/frame/watch.ts` | body를 MutationObserver로 보고, 50ms 모았다가 `readLog`. 결과가 같으면 안 보냄 |
| `src/frame/index.ts` | `watchMessages`의 결과를 `chrome.runtime.sendMessage`로 보냄 |
| `src/shared/protocol.ts` | 스냅샷 모양 `{type: 'z2:frame:snapshot', messages}`, 받은 메시지 확인 `isFrameSnapshot` |
| `src/background/route.ts` | 어디로 보낼지: `z2:frame:*`만, 같은 탭의 `frameId 0`으로 |
| `src/background/index.ts` | `onMessage`로 받아 `tabs.sendMessage`로 넘김 |
| `src/top/index.ts` | 스냅샷을 저장소에 반영하고 `[z2] top sync` 로그 |
| `src/top/store.ts` | `data-index`별로 모으기, 방이 바뀌면 비우기 |
| `src/shared/count.ts` | 로그용 개수(`countMessages`, 02에서 옮김)와 글자 수(`countChars`) |

크롬 API를 부르는 곳은 세 `index.ts`뿐이고, 나머지는 크롬 없이 테스트한다.

## 3. 자동 검증
- 테스트: `npm test` → Test Files 9 passed, Tests 42 passed (새로 18개: store 5, protocol 2, route 3, watch 6, count 2)
- 타입: `npm run typecheck` → 오류 없음
- 빌드: `npm run build` → `dist/top.js`, `dist/frame.js`, `dist/background.js`, `dist/manifest.json`
- **테스트가 실제로 잡아내는지 확인** (일부러 깨뜨렸다가 되돌림)

| 깨뜨린 것 | 실패한 테스트 |
|---|---|
| 저장소를 칸 번호 대신 키로 모음 | S3-3 "같은 칸의 키가 바뀌면…" |
| 대화방이 바뀌어도 안 비움 | S3-4 "대화방이 바뀌면…" |
| background의 "최상위가 보낸 건 안 보냄" 줄을 뺌 | "탭 밖에서 왔거나 최상위 프레임 자신이…" |
| 모으지 않고 변화마다 바로 읽음 | S3-1 "짧은 사이의 변화 여러 번을…" (처음엔 변화 3번을 한꺼번에 줘서 못 잡았다 → 10ms 간격으로 바꿔서 잡음) |
| 결과가 같아도 보냄 | S3-1 "읽은 결과가 같으면…" |
| 지켜볼 속성에서 `data-key`를 뺌 | "키가 바뀌면(전송 중 → 완료) 다시 보낸다" |
| **`WATCH_ATTRIBUTES` 자체가 없어짐** (Claude의 되돌리기 실수) | **테스트는 전부 통과**. 값이 `undefined`면 "모든 속성 감시"가 되어 동작이 같았다. 타입 검사만 잡는다 → 테스트 + 타입 검사를 둘 다 돌려야 하는 이유 |

- 헬스체크 (S3-5): 2026-12-06 01:11, 은관님 크롬 (확장 새로고침), **Claude가 Claude in Chrome으로 top 콘솔을 직접 읽음**. 메시지는 은관님이 보냄

| 시각 | 로그 (요약) | 뜻 |
|---|---|---|
| 01:11:43 | `rows 8, user 1, char 7, narration 2, final 8, chars 645` | 대화방을 열자마자 화면의 행 8개 |
| 01:11:46 | `rows 10, user 2, char 8, pending 1, local 1, chars 650` | 은관님 메시지(`pending`)와 답장 칸(`local`)이 생김 |
| 01:11:48 ~ 01:12:01 | `chars` 651 → 1034, 중간에 `narration` 2 → 3 | 답장이 약 13초 동안 늘어남 (스트리밍). 해설 블록이 새로 생김 |
| 01:12:01 | `final 9, pending 0, local 1, chars 1035` | 생성이 끝나면서 내 메시지가 `final`로. 답장은 `local-reply-` 그대로 (`zeta-map.md` "행 키의 변화"와 같음) |
| ~01:12:07 | 더 이상 로그 없음 | 멈춤 |

  - 이번에 중계(iframe → background → top)가 실제 크롬에서 동작하는 것도 같이 확인했다 (S3-2)
  - 처음엔 로그가 `Object`로만 나와 Claude가 숫자를 못 읽었다 → `log`가 객체를 JSON 글자로 찍게 바꿈 (`2bbc898`)
  - **발견**: 답장 하나에 `top sync` 로그가 **146줄** 찍혔다 (약 70ms마다). 글자 수가 바뀔 때마다 찍기 때문. 동작은 맞지만 콘솔이 시끄럽다 → 5단계 직접 수정 과제 후보

## 4. 근거와 결정
| 수용 기준 | 근거 |
|---|---|
| S3-1 | `watch.test.ts` "짧은 사이의 변화 여러 번을 모아서 한 번만 보낸다", "읽은 결과가 같으면 보내지 않는다" |
| S3-2 | `route.test.ts` 3개 + 실제 크롬에서 top이 스냅샷을 받음 |
| S3-3 | `store.test.ts` "같은 칸의 키가 바뀌면…", "생성 중인 답변이 늘어나면…" |
| S3-4 | `store.test.ts` "스냅샷에서 사라진 칸…", "대화방이 바뀌면…" |
| S3-5 | 위 헬스체크 표 (`pending` → `final`, `local` 등장 → `chars` 증가 → 멈춤) |

- 결정:
  - **로그를 JSON 글자로**: 콘솔에서 펼치지 않아도 보이고 Claude도 읽을 수 있다. 대신 DevTools에서 접고 펼치는 편의는 없어졌다
  - **`countMessages`를 `shared/count.ts`로 옮김**: top이 frame의 `parse.ts`를 가져다 쓰면 "top이 iframe 구조를 안다"는 모양이 된다. 개수 세기는 DOM과 상관없는 `Message` 계산이라 공용 위치가 맞다. 은관님의 `read-log.test.ts`는 import 줄만 바뀜
  - **frame의 `frame read` 로그는 처음 한 번만**: 이후 변화는 top 로그가 맡는다. 10초 안에 못 읽으면 `log-not-found` (02의 `no-rows` 구분은 없앰. 목록이 있고 행이 0개면 `rows: 0`으로 보인다)
  - **보내기 실패는 무시**: 받는 쪽이 없을 때(확장 새로고침 직후 등) 다음 스냅샷이 다시 가므로, 재시도 코드를 두지 않았다

## 5. 이해 확인

> 순서: 질문 → 고장 찾기 → 직접 수정. 코드를 열어 놓고 **자기 말로** 답한다. Claude는 틀렸거나 빠진 부분만 짚는다.

### 질문과 내 답

1. **(추적)** 은관님이 제타에서 메시지를 보낸 순간부터 top 콘솔에 `[z2] top sync {... "pending":1 ...}`가 찍히기까지, **어떤 파일의 어떤 함수(또는 크롬 API)를 어떤 순서로** 거치나? (시작: 제타 화면에 `pending-user-` 행이 생김)
   - A (2026-12-06, 힌트 3번 받음: 첫 파일, 부르는 곳 찾는 법, 받는 API 이름): ✅
     ```
     [frame] MutationObserver → gather → setTimeout(50ms) → readNow → onSnapshot(index.ts의 화살표 함수) → sendToTop
       → chrome.runtime.sendMessage
     [background] chrome.runtime.onMessage → routeOf → chrome.tabs.sendMessage(frameId 0)
     [top] chrome.runtime.onMessage → isFrameSnapshot → store.apply → store.list → countMessages + countChars → (지난 줄과 다르면) log
     ```
   - 처음 헷갈린 것: 첫 파일이 `fixtures.ts`인지 `watch.ts`인지 → `fixtures.ts`는 테스트만 import한다. 실제로 실행되는지는 **빌드 진입점(`index.ts`)에서 import되는지**로 본다
   - 놓쳤다가 찾은 것: `gather`와 `readNow` 사이의 `setTimeout` (정의한 함수만 따라가면 브라우저 타이머를 놓친다)
   - 바로잡은 것
     - `watchMessages`는 시작할 때 한 번만 불린다. 변화마다 불리는 건 `index.ts`가 넘긴 화살표 함수(`onSnapshot`)
     - frame의 `countMessages`는 `if (!sentAny)` 때문에 대화방을 열 때 한 번만 돈다. `pending: 1`을 만드는 건 top 쪽 호출
     - `readNow`는 콘솔에 찍지 않는다. 찍는 건 top
     - 접두사 검사는 `'z2:frame:snapshot'`이 아니라 `FRAME_PREFIX`(`'z2:frame:'`)
   - 내가 물은 것: "어디로 return하는지는 어떻게 알아?" → return은 **부른 곳**으로 간다. VS Code `Shift+F12`(모든 참조), `F12`(정의로), `Alt+←`(되돌아가기)
   - 배운 것: `runtime.sendMessage`는 확장 본체(background)로, `tabs.sendMessage`는 특정 탭·프레임으로 간다. 받는 쪽은 둘 다 `runtime.onMessage`
   - 배운 것: `if (json !== lastLine)`은 "지난번 찍은 줄과 다를 때만". 객체는 `!==`로 내용 비교가 안 돼서(같은 물건인지만 봄) JSON 글자로 바꿔 비교한다

2. **(왜)** 헬스체크에서 답장 하나에 `top sync` 로그가 146줄 찍혔다. 그런데 frame에는 "50ms 모았다가 한 번 읽기"와 "결과가 같으면 안 보내기" 규칙이 있다. 그런데도 왜 이렇게 많이 보냈을까? 두 규칙이 각각 **무엇은 막고 무엇은 못 막는지**로 설명해 보기.
   - 진행 중 (2026-12-07): 은관님이 직접 재현. 확장 로드한 크롬에서 메시지 1개 → `top sync` 로그가 답장 하나에 100줄 넘게 (Claude 확인 때 146줄과 같은 현상)
     - 덤으로 확인: 새로고침 후 첫 줄이 `final 10, local 0` → 지난 답장의 `local-reply-` 키가 새로고침하면 `message-`로 바뀐다 (`zeta-map.md` "행 키의 변화"와 같음)
   - 다음에 이어서 볼 것: ① 붙은 두 줄에서 바뀌는 숫자와 안 바뀌는 숫자 ② 바뀌는 숫자는 한 줄에 얼마씩? ③ 두 규칙에 대입
   - A (부분): "50ms 모으기가 없었다면 줄이 더 많았을 것" ✅ → 남은 것: 그런데도 왜 이렇게 많은지, 완전히 같은 줄이 있는지와 "같으면 안 보내기/안 찍기"가 왜 못 걸렀는지

3. **(만약)** 제타 화면에서 위로 한참 스크롤해서 예전 대화를 보다가 다시 맨 아래로 내려왔다. ① 그동안 `top sync`의 `rows`는 어떻게 변할까? ② 만약 `store.apply`가 "스냅샷에 없는 칸은 지운다" 방식이었다면 ①이 어떻게 달라지고, PiP(04)에는 어떤 문제가 생길까?
   - A:

4. **(만약)** `chrome://extensions`에서 확장만 새로고침하고 **제타 탭은 그대로 두면**, 이미 떠 있던 예전 frame 스크립트는 어떻게 될까? `src/frame/index.ts`의 `sendToTop`에 `.catch(() => {})`와 `try { } catch { }`가 **둘 다** 있는 이유와 연결해서 답하기. (모르면 "모르겠다"도 답이다. 그 경우 같이 확인해 본다)
   - A:

### 고장 찾기

> 질문을 다 답하면 Claude가 코드 한 군데를 몰래 망가뜨린다 (커밋하지 않은 변경으로). 은관님은 `npm test`, 타입 검사, 실제 크롬 로그로 원인을 찾아 고친다. `git diff`는 보지 않는다 (면접에서는 정답 diff가 없으니까).

### 직접 수정
- 과제: `top sync` 로그 줄이기. 답장 하나에 146줄 → **`chars`를 뺀 숫자가 바뀌었을 때만** 찍는다 (찍을 때 `chars`는 줄에 그대로 포함). 기대: 답장 하나에 2~3줄
  - 어디를 고칠지, 어떻게 확인할지(테스트로? 크롬으로?)도 직접 정한다
- 내가 한 변경:
- 막힌 곳과 배운 것:
