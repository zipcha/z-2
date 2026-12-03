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

## 3. 자동 검증
- 테스트:
- 헬스체크:

## 4. 근거와 결정
| 수용 기준 | 근거 |
|---|---|

- 결정:

## 5. 이해 확인
### 질문과 내 답

### 직접 수정
- 과제:
- 내가 한 변경:
- 막힌 곳과 배운 것:
