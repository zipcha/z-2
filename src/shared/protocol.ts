// 확장 안에서 프레임끼리 주고받는 메시지 모양.
// frame(iframe) → background → top(최상위 프레임): 스냅샷, 보내기 결과 (단위 03, 05)
// top → background → frame: 보내기 요청 (단위 05)
import type { Message } from './message';

/** frame이 보내는 메시지의 type 앞부분. background는 이걸 보고 top으로 전달한다 */
export const FRAME_PREFIX = 'z2:frame:';

/** top이 보내는 메시지의 type 앞부분. background는 이걸 보고 같은 탭의 iframe들로 전달한다 */
export const TOP_PREFIX = 'z2:top:';

/** 지금 DOM에 있는 행 전부를 읽은 결과 (스냅샷) */
export type FrameSnapshot = { type: 'z2:frame:snapshot'; messages: Message[] };

/** frame이 제타 메시지 목록을 끝내 못 찾았다 (요구사항 6절: 조용히 실패하지 않기) */
export type FrameNotFound = { type: 'z2:frame:not-found' };

/** PiP에서 입력한 글을 제타로 보내 달라는 요청 */
export type TopSend = { type: 'z2:top:send'; text: string };

/** 보내기 결과. 실패하면 이유를 담는다 */
export type FrameSent = { type: 'z2:frame:sent'; ok: boolean; reason?: string };

function typeOf(msg: unknown): unknown {
  return typeof msg === 'object' && msg !== null ? (msg as Record<string, unknown>).type : undefined;
}

/** 받은 메시지가 스냅샷인지 확인한다. 확장 메시지는 아무 모양이나 올 수 있어서 쓰기 전에 확인한다 */
export function isFrameSnapshot(msg: unknown): msg is FrameSnapshot {
  return typeOf(msg) === 'z2:frame:snapshot' && Array.isArray((msg as Record<string, unknown>).messages);
}

export function isFrameNotFound(msg: unknown): msg is FrameNotFound {
  return typeOf(msg) === 'z2:frame:not-found';
}

export function isTopSend(msg: unknown): msg is TopSend {
  return typeOf(msg) === 'z2:top:send' && typeof (msg as Record<string, unknown>).text === 'string';
}

export function isFrameSent(msg: unknown): msg is FrameSent {
  return typeOf(msg) === 'z2:frame:sent' && typeof (msg as Record<string, unknown>).ok === 'boolean';
}
