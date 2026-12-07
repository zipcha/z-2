// background의 전달 규칙 (S3-2, 단위 05). 크롬 API 없이 테스트할 수 있게 "어디로 보낼지"만 정한다.
import { FRAME_PREFIX, TOP_PREFIX } from '../shared/protocol';

/** 메시지를 보낸 쪽 정보 중 필요한 것만 (chrome.runtime.MessageSender의 일부) */
export type Sender = { tab?: { id?: number }; frameId?: number };

/**
 * 보낼 곳.
 * - frameId가 0이면 최상위 프레임만
 * - frameId가 없으면 그 탭의 모든 프레임 (대화 iframe의 frameId는 방을 옮길 때마다 바뀌어서 고정할 수 없다.
 *   받는 쪽 frame 스크립트가 warm.html인지 스스로 걸러낸다)
 */
export type Route = { tabId: number; frameId?: 0 };

const TOP_FRAME_ID = 0;

/**
 * - iframe이 보낸 `z2:frame:*` → 같은 탭의 최상위 프레임으로
 * - 최상위 프레임이 보낸 `z2:top:*` → 같은 탭의 모든 프레임으로
 * - 그 밖의 메시지(모양이 다르거나, 탭 밖에서 왔거나, 방향이 맞지 않는 것)는 보내지 않는다(null)
 */
export function routeOf(msg: unknown, sender: Sender): Route | null {
  if (typeof msg !== 'object' || msg === null) return null;
  const { type } = msg as Record<string, unknown>;
  if (typeof type !== 'string') return null;

  const tabId = sender.tab?.id;
  if (tabId === undefined) return null;
  const fromTop = sender.frameId === TOP_FRAME_ID;

  // 방향이 맞지 않으면 막는다: 자기에게 되돌아가는 고리, iframe이 top인 척하는 메시지
  if (type.startsWith(FRAME_PREFIX)) return fromTop ? null : { tabId, frameId: TOP_FRAME_ID };
  if (type.startsWith(TOP_PREFIX)) return fromTop ? { tabId } : null;
  return null;
}
