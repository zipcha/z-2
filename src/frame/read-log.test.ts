import { describe, expect, it } from 'vitest';
import { charRow, chatLog, firstGuideRow, mount, narrationBlock, speakerBlock, streamingRow, userRow } from './fixtures';
import { countMessages } from '../shared/count';
import { readLog } from './parse';

// 가상 스크롤처럼 DOM 순서를 일부러 섞어 둔 목록:
// DOM 순서 = 3, 안내, 1, 2 / data-index 순서 = 안내(0), 1, 2, 3
function sampleLog(): HTMLElement {
  return mount(
    chatLog(
      streamingRow(3,  'local-reply-1', speakerBlock('인물A', '대사3')) +
        firstGuideRow() +
        userRow(1, 'message-MESSAGE-1001-aaaa', '대사1') +
        userRow(2, 'pending-user-abcd', '대사2'),
    ),
  );
}

describe('readLog', () => {
  it('first-guide 행을 빼고 data-index 순으로 정렬한다 (S2-7)', () => {
    expect(readLog(sampleLog()).map((m) => m.index)).toEqual([1, 2, 3]);
  });

  it('state를 키 접두사대로 정한다 (S2-7)', () => {
    expect(readLog(sampleLog()).map((m) => [m.key, m.state])).toEqual([
      ['message-MESSAGE-1001-aaaa', 'final'],
      ['pending-user-abcd', 'pending'],
      ['local-reply-1', 'local'],
    ]);
  });

  it('행이 없으면 빈 목록', () => {
    expect(readLog(mount(chatLog(firstGuideRow())))).toEqual([]);
  });
});

describe('countMessages', () => {
  it('행, 내 메시지, 캐릭터 응답, 해설 블록 개수만 센다 (S2-8)', () => {
    const log = mount(
      chatLog(
        userRow(1, 'message-MESSAGE-1001-aaaa', '대사1') +
          charRow(2, 'message-MESSAGE-1002-bbbb', [
            narrationBlock('<p><em>해설1</em></p>') + speakerBlock('인물A', '<p>대사A</p>') + narrationBlock('<p><em>해설2</em></p>'),
          ]) +
          userRow(3, 'message-MESSAGE-1003-cccc', '대사3') +
          charRow(4, 'message-MESSAGE-1004-dddd', [speakerBlock('인물A', '<p>대사B</p>')]),
      ),
    );
    expect(countMessages(readLog(log))).toEqual({ rows: 4, user: 2, char: 2, narration: 2, final: 4, pending: 0, local: 0 });
  });

  it('결과에 대화 텍스트가 들어가지 않는다 (S2-8)', () => {
    const counts = countMessages(readLog(sampleLog()));
    expect(JSON.stringify(counts)).not.toMatch(/대사|인물/);
  });

  it("상태별 개수를 센다 (S2-8)", () => {
    const log = mount(
    chatLog(
      streamingRow(3,  'local-reply-1', speakerBlock('인물A', '대사3')) +
        firstGuideRow() +
        userRow(1, 'message-MESSAGE-1001-aaaa', '대사1') +
        userRow(2, 'pending-user-abcd', '대사2'),
      ),
    );
    expect(countMessages(readLog(log))).toEqual({ rows: 3, user: 2, char: 1, narration: 0, final: 1, pending:  1, local: 1})
  }); 
})