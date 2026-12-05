import { describe, expect, it } from 'vitest';
import { countChars } from './count';
import type { Message } from './message';

describe('countChars', () => {
  it('모든 메시지, 블록, 조각의 글자 수를 더한다', () => {
    const messages: Message[] = [
      { index: 1, key: 'message-1', state: 'final', role: 'user', blocks: [{ speaker: '나', segments: [{ kind: 'speech', text: '가나' }] }] },
      {
        index: 2,
        key: 'local-reply-1',
        state: 'local',
        role: 'char',
        blocks: [
          { speaker: null, segments: [{ kind: 'action', text: '다라마' }] },
          { speaker: '인물A', segments: [{ kind: 'speech', text: '바' }, { kind: 'action', text: '사아' }] },
        ],
      },
    ];
    expect(countChars(messages)).toBe(2 + 3 + 1 + 2);
  });

  it('메시지가 없으면 0', () => {
    expect(countChars([])).toBe(0);
  });
});
