import { describe, expect, it } from 'vitest';
import { charRow, mount, narrationBlock, plainCharRow, speakerBlock, streamingRow, userRow } from './fixtures';
import { readRow } from './parse';

describe('readRow', () => {
  it('내 메시지 행: role이 user이고 대사·묘사가 원래 순서대로 나온다 (S2-2)', () => {
    const row = mount(userRow(1, 'message-MESSAGE-1001-aaaa', '대사1 <em>묘사1</em> 대사2'));
    expect(readRow(row)).toEqual({
      index: 1,
      key: 'message-MESSAGE-1001-aaaa',
      state: 'final',
      role: 'user',
      blocks: [
        {
          speaker: '나',
          segments: [
            { kind: 'speech', text: '대사1' },
            { kind: 'action', text: '묘사1' },
            { kind: 'speech', text: '대사2' },
          ],
        },
      ],
    });
  });

  it('캐릭터 응답 행: role이 char이고 화자 이름과 대사·묘사가 순서대로 나온다 (S2-3)', () => {
    const row = mount(
      charRow(2, 'message-MESSAGE-1002-bbbb', [
        speakerBlock('인물A', '<p><em>묘사1</em></p><p>대사1</p><p><em>묘사2</em></p><p>대사2</p>'),
      ]),
    );
    const message = readRow(row);
    expect(message?.role).toBe('char');
    expect(message?.blocks).toEqual([
      {
        speaker: '인물A',
        segments: [
          { kind: 'action', text: '묘사1' },
          { kind: 'speech', text: '대사1' },
          { kind: 'action', text: '묘사2' },
          { kind: 'speech', text: '대사2' },
        ],
      },
    ]);
  });

  it('해설 블록과 여러 인물 말풍선이 섞인 행을 순서대로 블록으로 나눈다 (S2-4)', () => {
    const row = mount(
      charRow(3, 'message-MESSAGE-1003-cccc', [
        narrationBlock('<p><em>해설1</em></p>') +
          speakerBlock('인물A', '<p>대사A</p>') +
          speakerBlock('인물B', '<p><em>묘사B</em></p><p>대사B</p>') +
          narrationBlock('<p><em>해설2</em></p>'),
      ]),
    );
    expect(readRow(row)?.blocks).toEqual([
      { speaker: null, segments: [{ kind: 'action', text: '해설1' }] },
      { speaker: '인물A', segments: [{ kind: 'speech', text: '대사A' }] },
      {
        speaker: '인물B',
        segments: [
          { kind: 'action', text: '묘사B' },
          { kind: 'speech', text: '대사B' },
        ],
      },
      { speaker: null, segments: [{ kind: 'action', text: '해설2' }] },
    ]);
  });

  it('생성 중인 행: 같은 화자의 덩어리를 합치고, 마지막 원문 덩어리의 *도 나눈다 (S2-5)', () => {
    const row = mount(
      streamingRow(
        4,
        'local-reply-1',
        speakerBlock('인물A', '<p><em>묘사1</em></p><p>대사1</p>') + speakerBlock('인물A', '대사2 *묘사가 아직 쓰이는 중'),
      ),
    );
    expect(readRow(row)).toEqual({
      index: 4,
      key: 'local-reply-1',
      state: 'local',
      role: 'char',
      blocks: [
        {
          speaker: '인물A',
          segments: [
            { kind: 'action', text: '묘사1' },
            { kind: 'speech', text: '대사1' },
            { kind: 'speech', text: '대사2' },
            { kind: 'action', text: '묘사가 아직 쓰이는 중' },
          ],
        },
      ],
    });
  });

  it('재생성 답변이 여러 슬라이드에 있으면 지금 보이는 슬라이드만 읽는다 (S2-6)', () => {
    const row = mount(
      charRow(
        5,
        'message-MESSAGE-1005-eeee',
        [speakerBlock('인물A', '<p>첫 답변</p>'), speakerBlock('인물A', '<p>두번째 답변</p>'), speakerBlock('인물A', '<p>세번째 답변</p>')],
        1,
      ),
    );
    expect(readRow(row)?.blocks).toEqual([{ speaker: '인물A', segments: [{ kind: 'speech', text: '두번째 답변' }] }]);
  });

  it('swiper 없이 완성된 인트로 해설 행도 해설 블록으로 읽는다', () => {
    const row = mount(plainCharRow(1, 'message-MESSAGE-1000-zzzz', narrationBlock('<p><em>해설1</em></p>')));
    expect(readRow(row)).toEqual({
      index: 1,
      key: 'message-MESSAGE-1000-zzzz',
      state: 'final',
      role: 'char',
      blocks: [{ speaker: null, segments: [{ kind: 'action', text: '해설1' }] }],
    });
  });

  it('모르는 키 접두사나 숫자가 아닌 data-index는 대화 행이 아니다', () => {
    expect(readRow(mount(userRow(6, 'something-else-1', '대사1')))).toBeNull();
    const row = mount(userRow(7, 'message-MESSAGE-1007-gggg', '대사1'));
    row.dataset.index = 'x';
    expect(readRow(row)).toBeNull();
  });
});
