// 제타 대화 iframe의 DOM을 읽어 Message 데이터로 바꾸는 순수 함수들.
// 감시, 전송, 상태 저장은 하지 않는다. 같은 DOM이면 항상 같은 결과를 돌려준다 (docs/zstack/02-dom-parser.md).

import type { Block, Message, Segment } from '../shared/message';
import { ACTION_MARK, ACTION_TAG, KEY_PREFIXES, SEL, SPEAKER_MAX_UP } from './zeta-map';

/**
 * 메시지 목록([role="log"]) 전체를 읽는다 (S2-7).
 * 안내 줄(first-guide)과 대화 행이 아닌 것은 빼고, data-index 순으로 정렬한다.
 * 가상 스크롤이라 DOM 순서는 믿지 않는다.
 */
export function readLog(log: Element): Message[] {
  const messages: Message[] = [];
  for (const row of log.querySelectorAll<HTMLElement>(SEL.row)) {
    const message = readRow(row);
    if (message) messages.push(message);
  }
  return messages.sort((a, b) => a.index - b.index);
}

/** 헬스체크 로그용 개수 요약. 텍스트는 절대 담지 않는다 (S2-8) */
export function countMessages(messages: Message[]) {
  const char = messages.filter((m) => m.role === 'char');
  return {
    rows: messages.length,
    user: messages.length - char.length,
    char: char.length,
    narration: char.flatMap((m) => m.blocks).filter((b) => b.speaker === null).length,
    final: messages.filter((m) => m.state === 'final').length,
    pending: messages.filter((m) => m.state === 'pending').length,
    local: messages.filter((m) => m.state === 'local').length,
  };
}

/**
 * 메시지 행 하나를 읽는다. 대화 행이 아니면(접두사를 모르는 키, 숫자가 아닌 data-index) null.
 *
 * - 내 행: 내 말풍선(.bg-bubble-user) 안의 본문만 읽는다
 * - 캐릭터 행: 재생성 답변 중 지금 보이는 카드(.swiper-slide-active)만 읽는다.
 *   생성 중에는 아직 카드가 없어서 행 전체를 읽는다
 * - 본문(.chat) 하나가 블록 하나. 같은 화자의 블록이 이어지면(생성 중 덩어리) 하나로 합친다
 */
export function readRow(row: HTMLElement): Message | null {
  const key = row.dataset.key ?? '';
  const state = stateOf(key);
  const index = Number(row.dataset.index);
  if (state === null || !Number.isInteger(index)) return null;

  const userBubble = row.querySelector(SEL.userBubble);
  const scope = userBubble ?? row.querySelector(SEL.activeSlide) ?? row;

  const blocks: Block[] = [];
  for (const body of scope.querySelectorAll(SEL.body)) {
    const speaker = speakerOf(body, row);
    const segments = parseSegments(body);
    const last = blocks[blocks.length - 1];
    if (last && last.speaker === speaker) last.segments.push(...segments);
    else blocks.push({ speaker, segments });
  }

  return { index, key, state, role: userBubble ? 'user' : 'char', blocks };
}

/** data-key 접두사로 상태를 정한다. 모르는 접두사면 null */
function stateOf(key: string): Message['state'] | null {
  for (const [prefix, state] of KEY_PREFIXES) {
    if (key.startsWith(prefix)) return state;
  }
  return null;
}

/**
 * 본문에서 위로 최대 SPEAKER_MAX_UP 단계 올라가며 화자 이름을 찾는다.
 * 이름이 정확히 하나인 요소를 만나면 그 이름. 이름이 여러 개인 높이(여러 블록을 감싸는 곳)에
 * 닿거나 끝까지 없으면 해설로 보고 null.
 */
function speakerOf(body: Element, row: Element): string | null {
  let el: Element | null = body;
  for (let up = 0; up < SPEAKER_MAX_UP && el && el !== row; up++) {
    el = el.parentElement;
    if (!el) break;
    const names = el.querySelectorAll(SEL.speaker);
    if (names.length === 1) return names[0].textContent?.trim() || null;
    if (names.length > 1) return null;
  }
  return null;
}

/**
 * 본문(.chat) 하나를 대사·상황 묘사 조각으로 나눈다. 원래 순서를 지킨다.
 *
 * - 완성된 캐릭터 본문: `<p>`가 문단이고, 그 안의 `<em>`이 상황 묘사
 * - 내 메시지 본문: `<p>` 없이 본문에 텍스트와 `<em>`이 바로 있다
 * - 생성 중인 마지막 덩어리: `<p>` 없이 원문 그대로라 `*...*`를 직접 나눈다.
 *   닫히지 않은 `*` 뒤는 아직 쓰이는 중인 상황 묘사로 본다
 *
 * 같은 문단 안에서 같은 종류가 이어지면 한 조각으로 합친다. 문단이 다르면 합치지 않는다.
 */
export function parseSegments(body: Element): Segment[] {
  const out: Array<Segment & { paragraph: Element }> = [];

  const push = (kind: Segment['kind'], raw: string, paragraph: Element) => {
    const text = raw.trim();
    if (!text) return;
    const last = out[out.length - 1];
    if (last && last.kind === kind && last.paragraph === paragraph) last.text += ' ' + text;
    else out.push({ kind, text, paragraph });
  };

  const paragraphs = [...body.querySelectorAll(SEL.paragraph)];
  for (const paragraph of paragraphs.length > 0 ? paragraphs : [body]) {
    for (const node of paragraph.childNodes) {
      if (node.nodeType === Node.ELEMENT_NODE && (node as Element).tagName === ACTION_TAG) {
        push('action', node.textContent ?? '', paragraph);
        continue;
      }
      // 원문 텍스트: `*`로 자르면 홀수 번째 조각이 `*` 안쪽(상황 묘사)이다
      const parts = (node.textContent ?? '').split(ACTION_MARK);
      parts.forEach((part, i) => push(i % 2 === 1 ? 'action' : 'speech', part, paragraph));
    }
  }

  return out.map(({ kind, text }) => ({ kind, text }));
}
