import { describe, expect, it } from 'vitest';
import { routeOf } from './route';

const snapshot = { type: 'z2:frame:snapshot', messages: [] };
const fromIframe = { tab: { id: 7 }, frameId: 123 };

describe('routeOf', () => {
  it('iframe이 보낸 z2:frame: 메시지는 같은 탭의 최상위 프레임(0)으로 보낸다 (S3-2)', () => {
    expect(routeOf(snapshot, fromIframe)).toEqual({ tabId: 7, frameId: 0 });
  });

  it('다른 모양의 메시지는 보내지 않는다 (S3-2)', () => {
    expect(routeOf({ type: 'z2:top:send' }, fromIframe)).toBeNull();
    expect(routeOf({ type: 'other' }, fromIframe)).toBeNull();
    expect(routeOf({}, fromIframe)).toBeNull();
    expect(routeOf(null, fromIframe)).toBeNull();
    expect(routeOf('z2:frame:snapshot', fromIframe)).toBeNull();
  });

  it('탭 밖에서 왔거나 최상위 프레임 자신이 보낸 메시지는 보내지 않는다', () => {
    expect(routeOf(snapshot, { frameId: 123 })).toBeNull();
    expect(routeOf(snapshot, { tab: { id: 7 }, frameId: 0 })).toBeNull();
  });

  it('최상위 프레임이 보낸 z2:top: 메시지는 같은 탭의 모든 프레임으로 보낸다 (단위 05)', () => {
    expect(routeOf({ type: 'z2:top:send', text: '안녕' }, { tab: { id: 7 }, frameId: 0 })).toEqual({ tabId: 7 });
  });

  it('iframe이 보낸 z2:top: 메시지는 전달하지 않는다 (방향이 맞지 않음)', () => {
    expect(routeOf({ type: 'z2:top:send', text: '안녕' }, fromIframe)).toBeNull();
  });
});
