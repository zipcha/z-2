import { describe, expect, it } from 'vitest';
import { isFrameSnapshot } from './protocol';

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
