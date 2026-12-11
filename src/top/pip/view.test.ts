import { beforeEach, describe, expect, it } from 'vitest';
import type { Block, Message } from '../../shared/message';
import { createPipView, groupBlocks } from './view';

// 텍스트는 가짜 (대화 내용을 저장소에 남기지 않는다)
const speech = (text: string) => ({ kind: 'speech' as const, text });
const action = (text: string) => ({ kind: 'action' as const, text });
function msg(index: number, role: Message['role'], blocks: Block[]): Message {
  return { index, key: `message-MESSAGE-${index}`, state: 'final', role, blocks };
}

const conversation = [
  msg(1, 'char', [{ speaker: null, segments: [action('해설1')] }]),
  msg(2, 'user', [{ speaker: '나', segments: [speech('대사1'), action('묘사1')] }]),
  msg(3, 'char', [
    { speaker: '인물A', segments: [action('묘사2'), speech('대사2')] },
    { speaker: '인물A', segments: [speech('대사3')] },
    { speaker: '인물B', segments: [speech('대사4')] },
  ]),
];

describe('groupBlocks', () => {
  it('해설은 note, 같은 사람이 이어서 말한 블록은 하나로 묶는다', () => {
    expect(groupBlocks(conversation).map((g) => (g.kind === 'note' ? 'note' : `${g.name}:${g.blocks.length}`))).toEqual([
      'note',
      '나:1',
      '인물A:2',
      '인물B:1',
    ]);
  });

  it('이름이 없는 내 블록은 "나"로 그린다 (해설로 보지 않는다)', () => {
    const groups = groupBlocks([msg(1, 'user', [{ speaker: null, segments: [speech('대사1')] }])]);
    expect(groups).toEqual([{ kind: 'person', index: 1, name: '나', role: 'user', blocks: expect.any(Array) }]);
  });
});

describe('createPipView', () => {
  let sent: string[];
  let view: ReturnType<typeof createPipView>;

  beforeEach(() => {
    document.head.innerHTML = '';
    document.body.innerHTML = '';
    sent = [];
    view = createPipView(document, { onSend: (text) => sent.push(text) });
  });

  const $ = (sel: string) => document.querySelector<HTMLElement>(sel)!;
  const $$ = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)];

  it('대사는 일반 글자, 상황 묘사는 action으로 원래 순서대로 그린다 (FR-6)', () => {
    view.update({ messages: conversation, typing: false, notFound: false });
    const lines = $$('.msg')[1].querySelectorAll('.line');
    expect([...lines].map((l) => [l.textContent, l.classList.contains('action')])).toEqual([
      ['묘사2', true],
      ['대사2', false],
      ['대사3', false],
    ]);
    expect($$('.note .line').map((l) => l.textContent)).toEqual(['해설1']);
    expect($$('.msg .name').map((n) => n.textContent)).toEqual(['나', '인물A', '인물B']);
  });

  it('대화 텍스트는 HTML로 해석하지 않는다', () => {
    view.update({ messages: [msg(1, 'char', [{ speaker: '<b>인물</b>', segments: [speech('<img src=x onerror=alert(1)>')] }])], typing: false, notFound: false });
    expect(document.querySelector('img')).toBeNull();
    expect($('.msg .line').textContent).toBe('<img src=x onerror=alert(1)>');
  });

  it('입력 중이면 마지막 캐릭터 이름으로 표시한다', () => {
    view.update({ messages: conversation, typing: true, notFound: false });
    expect($('.typing').textContent).toBe('인물B님이 입력 중입니다…');
    view.update({ messages: conversation, typing: false, notFound: false });
    expect($('.typing').textContent).toBe('');
  });

  it('제타 화면을 못 읽으면 안내를 띄운다 (요구사항 6절)', () => {
    view.update({ messages: [], typing: false, notFound: true });
    expect($('.banner').hidden).toBe(false);
    expect($('.banner').textContent).toBe('제타 화면 구조를 읽지 못했어요');
  });

  it('Enter로 보내고 입력창을 비운다. 한글 조합 중 Enter와 빈 글은 보내지 않는다 (FR-7)', () => {
    const input = $('textarea') as HTMLTextAreaElement;
    input.value = '  대사1  ';
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true }));
    expect(sent).toEqual([]);

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(sent).toEqual(['대사1']);
    expect(input.value).toBe('');

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(sent).toEqual(['대사1']);
  });

  it('Shift+Enter는 보내지 않는다 (줄 바꿈)', () => {
    const input = $('textarea') as HTMLTextAreaElement;
    input.value = '대사1';
    const e = new KeyboardEvent('keydown', { key: 'Enter', shiftKey: true, cancelable: true });
    input.dispatchEvent(e);
    expect(sent).toEqual([]);
    expect(e.defaultPrevented).toBe(false);
  });

  it('보내기에 실패하면 알리고 보낸 글을 입력창에 되돌린다', () => {
    const input = $('textarea') as HTMLTextAreaElement;
    input.value = '대사1';
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    view.sendResult(false);
    expect(input.value).toBe('대사1');
    expect($('.banner').hidden).toBe(false);

    view.sendResult(true);
    expect($('.banner').hidden).toBe(true);
  });

  it('아바타에는 성을 뺀 이름, 헤더에는 멤버 수가 보인다 (단위 07)', () => {
    view.update({ messages: [msg(1, 'char', [{ speaker: '한서아', segments: [speech('대사1')] }])], typing: false, notFound: false });
    expect($('.msg .avatar').textContent).toBe('서아');
    expect($('.msg .name').textContent).toBe('한서아');
    expect($('.members .count').textContent).toBe('1');
  });

  it('아바타 색은 등장 순서대로 사람마다 다르고, 다시 그려도 바뀌지 않는다', () => {
    // 예전 이름 해시로는 셋 다 같은 색이었던 이름들
    const people = ['일진녀 수현', '최은관', '한서아'];
    const colorsOf = () => $$('.msg .avatar').map((a) => a.style.background);
    view.update({ messages: people.map((name, i) => msg(i + 1, 'char', [{ speaker: name, segments: [speech('대사1')] }])), typing: false, notFound: false });
    const first = colorsOf();
    expect(new Set(first).size).toBe(3);

    // 앞사람이 다시 말해도, 순서가 바뀌어 그려져도 색은 그대로
    view.update({
      messages: [msg(4, 'char', [{ speaker: '한서아', segments: [speech('대사2')] }]), msg(5, 'char', [{ speaker: '일진녀 수현', segments: [speech('대사3')] }])],
      typing: false,
      notFound: false,
    });
    expect(colorsOf()).toEqual([first[2], first[0]]);
  });

  it('이름 옆에는 메시지를 처음 본 시각이 보이고, 다시 그려도 바뀌지 않는다', () => {
    document.head.innerHTML = '';
    document.body.innerHTML = '';
    let clock = new Date(2026, 11, 7, 15, 42);
    view = createPipView(document, { onSend: () => {}, now: () => clock });
    const first = [msg(1, 'user', [{ speaker: '최은관', segments: [speech('대사1')] }])];
    view.update({ messages: first, typing: false, notFound: false });
    clock = new Date(2026, 11, 7, 15, 50);
    view.update({ messages: [...first, msg(2, 'char', [{ speaker: '한서아', segments: [speech('대사2')] }])], typing: false, notFound: false });
    expect($$('.msg .time').map((t) => t.textContent)).toEqual(['오후 3:42', '오후 3:50']);
  });

  it('대화방이 바뀌면 처음 본 시각을 새로 잰다 (칸 번호가 같아도 이전 방의 시각을 쓰지 않는다)', () => {
    document.head.innerHTML = '';
    document.body.innerHTML = '';
    let clock = new Date(2026, 11, 7, 15, 42);
    view = createPipView(document, { onSend: () => {}, now: () => clock });
    const one = [msg(1, 'user', [{ speaker: '최은관', segments: [speech('대사1')] }])];
    view.update({ messages: one, typing: false, notFound: false, room: 'room-1' });
    clock = new Date(2026, 11, 7, 16, 5);
    view.update({ messages: one, typing: false, notFound: false, room: 'room-1' });
    expect($('.msg .time').textContent).toBe('오후 3:42');
    view.update({ messages: one, typing: false, notFound: false, room: 'room-2' });
    expect($('.msg .time').textContent).toBe('오후 4:05');
  });

  it('시간 초과로 실패 처리한 뒤 성공이 늦게 오면, 되돌려 놓은 글을 지운다 (두 번 보내지 않게)', () => {
    const input = $('textarea') as HTMLTextAreaElement;
    input.value = '대사1';
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    view.sendResult(false);
    expect(input.value).toBe('대사1');
    view.sendResult(true);
    expect(input.value).toBe('');
    expect($('.banner').hidden).toBe(true);
    expect($('.send-group').classList.contains('ready')).toBe(false);
  });

  it('되돌려 놓은 글을 사용자가 고쳤으면, 늦게 온 성공이 지우지 않는다', () => {
    const input = $('textarea') as HTMLTextAreaElement;
    input.value = '대사1';
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    view.sendResult(false);
    input.value = '대사1 고침';
    view.sendResult(true);
    expect(input.value).toBe('대사1 고침');
  });

  it('입력창에 글이 있을 때만 보내기 버튼 묶음이 초록색(ready)이다', () => {
    const input = $('textarea') as HTMLTextAreaElement;
    const button = $('.send-group');
    expect(button.classList.contains('ready')).toBe(false);
    input.value = '대사1';
    input.dispatchEvent(new Event('input'));
    expect(button.classList.contains('ready')).toBe(true);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(button.classList.contains('ready')).toBe(false);
  });

  it('메시지가 없으면 빈 안내를 보인다', () => {
    view.update({ messages: [], typing: false, notFound: false });
    expect($('.empty')).not.toBeNull();
    expect($('.day').hidden).toBe(true);
  });

  it('"오늘" 구분선은 스크롤되는 목록 밖에 있어서 메시지를 가리지 않는다', () => {
    view.update({ messages: conversation, typing: false, notFound: false });
    expect($('.day').hidden).toBe(false);
    expect($('.day').closest('.list')).toBeNull();
  });
});

describe('채널 이름 바꾸기', () => {
  let renamed: string[];

  beforeEach(() => {
    document.head.innerHTML = '';
    document.body.innerHTML = '';
    renamed = [];
    createPipView(document, { onSend: () => {}, channel: '디자인-리뷰', onRename: (c) => renamed.push(c) });
  });

  const $ = (sel: string) => document.querySelector<HTMLElement>(sel)!;
  const edit = () => {
    $('.ch').click();
    return $('.ch-edit') as HTMLInputElement;
  };

  it('저장된 이름이 헤더, 입력창 안내, 창 제목에 보인다', () => {
    expect($('.ch-name').textContent).toBe('디자인-리뷰');
    expect(($('textarea') as HTMLTextAreaElement).placeholder).toBe('#디자인-리뷰에 메시지 보내기');
    expect(document.title).toBe('디자인-리뷰');
  });

  it('이름을 누르고 Enter를 치면 다듬어서 바꾸고 알린다', () => {
    const field = edit();
    field.value = 'Weekly Sync';
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(renamed).toEqual(['weekly-sync']);
    expect($('.ch-edit')).toBeNull();
    expect($('.ch-name').textContent).toBe('weekly-sync');
    expect(($('textarea') as HTMLTextAreaElement).placeholder).toBe('#weekly-sync에 메시지 보내기');
  });

  it('Esc는 취소, 빈 이름은 저장하지 않는다', () => {
    let field = edit();
    field.value = '다른-이름';
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    field = edit();
    field.value = '   ';
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(renamed).toEqual([]);
    expect($('.ch-name').textContent).toBe('디자인-리뷰');
  });

  it('한글 조합 중 Enter로는 끝나지 않는다', () => {
    const field = edit();
    field.value = '마케';
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true }));
    expect($('.ch-edit')).not.toBeNull();
  });
});
