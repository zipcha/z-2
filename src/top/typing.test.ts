import { describe, expect, it } from 'vitest';
import type { Message } from '../shared/message';
import { QUIET_MS, REPLY_WAIT_MS, createTypingTracker } from './typing';

function msg(index: number, key: string, role: Message['role'], text: string): Message {
  const state: Message['state'] = key.startsWith('pending-user-') ? 'pending' : key.startsWith('local-reply-') ? 'local' : 'final';
  return { index, key, state, role, blocks: [{ speaker: null, segments: [{ kind: 'speech', text }] }] };
}

const old = [msg(1, 'message-MESSAGE-1', 'user', '대사1'), msg(2, 'message-MESSAGE-2', 'char', '대사2')];

describe('createTypingTracker', () => {
  it('처음 열었을 때 예전 대화만 있으면 입력 중이 아니다', () => {
    const t = createTypingTracker();
    expect(t.update(old, 0).typing).toBe(false);
  });

  it('처음 열었을 때 마지막이 확정된 내 메시지여도, 방금 바뀐 게 아니면 입력 중이 아니다', () => {
    const t = createTypingTracker();
    expect(t.update([msg(1, 'message-MESSAGE-1', 'user', '대사1')], 0).typing).toBe(false);
  });

  it('보내기 → 확정 → 답변 생성 → 멈춤 흐름을 따라간다', () => {
    const t = createTypingTracker();
    t.update(old, 0);

    // 보낸 직후 (pending)
    const sent = [...old, msg(3, 'pending-user-x', 'user', '대사3')];
    expect(t.update(sent, 100).typing).toBe(true);

    // 내 메시지 확정, 답변 행은 아직
    const confirmed = [...old, msg(3, 'message-MESSAGE-3', 'user', '대사3')];
    expect(t.update(confirmed, 200)).toEqual({ typing: true, recheckInMs: REPLY_WAIT_MS });

    // 답변이 늘어난다
    expect(t.update([...confirmed, msg(4, 'local-reply-1', 'char', '대')], 1700).typing).toBe(true);
    expect(t.update([...confirmed, msg(4, 'local-reply-1', 'char', '대사')], 1800)).toEqual({ typing: true, recheckInMs: QUIET_MS });

    // 한동안 안 늘어나면 끝
    expect(t.update([...confirmed, msg(4, 'local-reply-1', 'char', '대사')], 1800 + QUIET_MS).typing).toBe(false);
  });

  it('대화방을 옮기면 처음 연 것처럼 본다: 새 방의 마지막이 내 메시지여도 입력 중이 아니다', () => {
    const t = createTypingTracker();
    t.update(old, 0, 'room-1');
    // 다른 방: 마지막 메시지가 확정된 내 메시지. 방금 보낸 게 아니라 원래 그 방에 있던 것
    const otherRoom = [msg(1, 'message-MESSAGE-7', 'user', '대사7')];
    expect(t.update(otherRoom, 100, 'room-2').typing).toBe(false);
    // 그 방에서 실제로 보내면 다시 따라간다
    expect(t.update([...otherRoom, msg(2, 'pending-user-y', 'user', '대사8')], 200, 'room-2').typing).toBe(true);
  });

  it('답변 행이 끝내 안 생기면 기다림이 끝난다', () => {
    const t = createTypingTracker();
    t.update(old, 0);
    t.update([...old, msg(3, 'message-MESSAGE-3', 'user', '대사3')], 100);
    expect(t.update([...old, msg(3, 'message-MESSAGE-3', 'user', '대사3')], 100 + REPLY_WAIT_MS).typing).toBe(false);
  });
});
