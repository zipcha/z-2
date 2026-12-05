// 확장 안에서 프레임끼리 주고받는 메시지 모양.
// frame(iframe) → background → top(최상위 프레임) 순서로 전달된다 (docs/zstack/03-realtime-sync.md).
import type { Message } from './message';

/** frame이 보내는 메시지의 type 앞부분. background는 이걸 보고 top으로 전달한다 */
export const FRAME_PREFIX = 'z2:frame:';

/** 지금 DOM에 있는 행 전부를 읽은 결과 (스냅샷) */
export type FrameSnapshot = { type: 'z2:frame:snapshot'; messages: Message[] };

/** 받은 메시지가 스냅샷인지 확인한다. 확장 메시지는 아무 모양이나 올 수 있어서 쓰기 전에 확인한다 */
export function isFrameSnapshot(msg: unknown): msg is FrameSnapshot {
  if (typeof msg !== 'object' || msg === null) return false;
  const { type, messages } = msg as Record<string, unknown>;
  return type === 'z2:frame:snapshot' && Array.isArray(messages);
}
