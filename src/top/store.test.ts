import { describe, expect, it } from 'vitest';
import type { Message } from '../shared/message';
import { createStore } from './store';

// 저장소 테스트는 DOM이 필요 없어서 Message를 바로 만든다 (텍스트는 가짜)
function msg(index: number, key: string, text: string, role: Message['role'] = 'user'): Message {
  const state: Message['state'] = key.startsWith('pending-user-') ? 'pending' : key.startsWith('local-reply-') ? 'local' : 'final';
  return { index, key, state, role, blocks: [{ speaker: null, segments: [{ kind: 'speech', text }] }] };
}

describe('createStore', () => {
  it('칸 번호 순으로 모은다', () => {
    const store = createStore();
    store.apply('room-1', [msg(2, 'message-MESSAGE-2', '대사2'), msg(1, 'message-MESSAGE-1', '대사1')]);
    expect(store.list().map((m) => m.index)).toEqual([1, 2]);
  });

  it('같은 칸의 키가 바뀌면 중복 없이 새 내용으로 바뀐다 (S3-3)', () => {
    const store = createStore();
    store.apply('room-1', [msg(1, 'pending-user-abcd', '대사1')]);
    store.apply('room-1', [msg(1, 'message-MESSAGE-1001-aaaa', '대사1')]);
    expect(store.list().map((m) => [m.index, m.key, m.state])).toEqual([[1, 'message-MESSAGE-1001-aaaa', 'final']]);
  });

  it('생성 중인 답변이 늘어나면 같은 칸이 최신 내용으로 바뀐다 (S3-3)', () => {
    const store = createStore();
    store.apply('room-1', [msg(3, 'local-reply-1', '대사', 'char')]);
    store.apply('room-1', [msg(3, 'local-reply-1', '대사가 늘어남', 'char')]);
    expect(store.list()).toHaveLength(1);
    expect(store.list()[0].blocks[0].segments[0].text).toBe('대사가 늘어남');
  });

  it('스냅샷에서 사라진 칸(화면 밖으로 나간 행)은 지우지 않는다 (S3-4)', () => {
    const store = createStore();
    store.apply('room-1', [msg(1, 'message-MESSAGE-1', '대사1'), msg(2, 'message-MESSAGE-2', '대사2')]);
    store.apply('room-1', [msg(2, 'message-MESSAGE-2', '대사2'), msg(3, 'message-MESSAGE-3', '대사3')]);
    expect(store.list().map((m) => m.index)).toEqual([1, 2, 3]);
  });

  it('대화방이 바뀌면 전부 비우고 새로 모은다 (S3-4)', () => {
    const store = createStore();
    store.apply('room-1', [msg(1, 'message-MESSAGE-1', '대사1'), msg(2, 'message-MESSAGE-2', '대사2')]);
    store.apply('room-2', [msg(1, 'message-MESSAGE-9', '다른 방 대사')]);
    expect(store.list().map((m) => m.key)).toEqual(['message-MESSAGE-9']);
    expect(store.room()).toBe('room-2');
  });
});
