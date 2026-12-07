import { describe, expect, it } from 'vitest';
import { isFrameNotFound, isFrameSent, isFrameSnapshot, isTopSend } from './protocol';

describe('isFrameSnapshot', () => {
  it('type이 스냅샷이고 messages가 배열이면 스냅샷이다', () => {
    expect(isFrameSnapshot({ type: 'z2:frame:snapshot', messages: [] })).toBe(true);
  });

  it('다른 모양은 스냅샷이 아니다', () => {
    expect(isFrameSnapshot(null)).toBe(false);
    expect(isFrameSnapshot('z2:frame:snapshot')).toBe(false);
    expect(isFrameSnapshot({ type: 'z2:frame:snapshot' })).toBe(false);
    expect(isFrameSnapshot({ type: 'other', messages: [] })).toBe(false);
  });
});

describe('보내기 메시지 (단위 05)', () => {
  it('isTopSend: text가 글자여야 한다', () => {
    expect(isTopSend({ type: 'z2:top:send', text: '안녕' })).toBe(true);
    expect(isTopSend({ type: 'z2:top:send' })).toBe(false);
    expect(isTopSend({ type: 'z2:top:send', text: 1 })).toBe(false);
  });

  it('isFrameSent: ok가 참거짓이어야 한다', () => {
    expect(isFrameSent({ type: 'z2:frame:sent', ok: false, reason: 'textarea-not-found' })).toBe(true);
    expect(isFrameSent({ type: 'z2:frame:sent' })).toBe(false);
  });

  it('isFrameNotFound', () => {
    expect(isFrameNotFound({ type: 'z2:frame:not-found' })).toBe(true);
    expect(isFrameNotFound({ type: 'z2:frame:snapshot', messages: [] })).toBe(false);
  });
});
