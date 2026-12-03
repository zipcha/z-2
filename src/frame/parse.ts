// 제타 대화 iframe의 DOM을 읽어 Message 데이터로 바꾸는 순수 함수들.
// 감시, 전송, 상태 저장은 하지 않는다. 같은 DOM이면 항상 같은 결과를 돌려준다 (docs/zstack/02-dom-parser.md).

import type { Segment } from '../shared/message';
import { ACTION_MARK, ACTION_TAG, SEL } from './zeta-map';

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
