import { describe, expect, it } from 'vitest';
import { parseSegments } from './parse';

// 본문(.chat) 하나만 만들어서 parseSegments에 넣는다.
// 텍스트는 가짜("대사1", "묘사1")이고, 태그 구조만 실제 제타와 같다.
function chat(innerHtml: string): Element {
  const div = document.createElement('div');
  div.className = 'chat whitespace-pre-wrap text-white';
  div.innerHTML = innerHtml;
  return div;
}

describe('parseSegments', () => {
  it('내 메시지: <p> 없이 텍스트와 <em>이 바로 있어도 원래 순서대로 나눈다 (S2-2)', () => {
    const body = chat('대사1 <em>묘사1</em> 대사2');
    expect(parseSegments(body)).toEqual([
      { kind: 'speech', text: '대사1' },
      { kind: 'action', text: '묘사1' },
      { kind: 'speech', text: '대사2' },
    ]);
  });

  it('캐릭터 응답: <p>와 <p><em>이 번갈아 나오면 원래 순서대로 나눈다 (S2-3)', () => {
    const body = chat(
      '<p><em class="pr-1 text-white/70">묘사1</em></p>' +
        '<p>대사1</p>' +
        '<p><em class="pr-1 text-white/70">묘사2</em></p>' +
        '<p>대사2</p>',
    );
    expect(parseSegments(body)).toEqual([
      { kind: 'action', text: '묘사1' },
      { kind: 'speech', text: '대사1' },
      { kind: 'action', text: '묘사2' },
      { kind: 'speech', text: '대사2' },
    ]);
  });

  it('같은 종류라도 문단이 다르면 합치지 않는다 (S2-3)', () => {
    const body = chat('<p><em>묘사1</em></p><p><em>묘사2</em></p>');
    expect(parseSegments(body)).toEqual([
      { kind: 'action', text: '묘사1' },
      { kind: 'action', text: '묘사2' },
    ]);
  });

  it('한 문단 안에 묘사와 대사가 같이 있으면 그 안에서도 나눈다 (S2-3)', () => {
    const body = chat('<p><em>묘사1</em> 대사1</p>');
    expect(parseSegments(body)).toEqual([
      { kind: 'action', text: '묘사1' },
      { kind: 'speech', text: '대사1' },
    ]);
  });

  it('생성 중인 원문의 *...*를 묘사로 나눈다 (S2-5)', () => {
    const body = chat('대사1 *묘사1* 대사2');
    expect(parseSegments(body)).toEqual([
      { kind: 'speech', text: '대사1' },
      { kind: 'action', text: '묘사1' },
      { kind: 'speech', text: '대사2' },
    ]);
  });

  it('닫히지 않은 * 뒤는 쓰이는 중인 묘사로 본다 (S2-5)', () => {
    const body = chat('대사1 *묘사가 아직 쓰이는 중');
    expect(parseSegments(body)).toEqual([
      { kind: 'speech', text: '대사1' },
      { kind: 'action', text: '묘사가 아직 쓰이는 중' },
    ]);
  });

  it('빈 본문은 빈 목록', () => {
    expect(parseSegments(chat(''))).toEqual([]);
    expect(parseSegments(chat('<p> </p>'))).toEqual([]);
  });
});
