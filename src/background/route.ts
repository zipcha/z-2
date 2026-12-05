// background의 전달 규칙 (S3-2). 크롬 API 없이 테스트할 수 있게 "어디로 보낼지"만 정한다.
import { FRAME_PREFIX } from '../shared/protocol';

/** 메시지를 보낸 쪽 정보 중 필요한 것만 (chrome.runtime.MessageSender의 일부) */
export type Sender = { tab?: { id?: number }; frameId?: number };

/** 보낼 곳. 최상위 프레임의 frameId는 항상 0이다 */
export type Route = { tabId: number; frameId: 0 };

const TOP_FRAME_ID = 0;

/**
 * frame이 보낸 `z2:frame:*` 메시지면, 같은 탭의 최상위 프레임으로 보낸다.
 * 그 밖의 메시지(모양이 다르거나, 탭 밖에서 왔거나, 최상위 프레임 자신이 보낸 것)는 보내지 않는다(null).
 */
export function routeOf(msg: unknown, sender: Sender): Route | null {
  if (typeof msg !== 'object' || msg === null) return null;
  const { type } = msg as Record<string, unknown>;
  if (typeof type !== 'string' || !type.startsWith(FRAME_PREFIX)) return null;

  const tabId = sender.tab?.id;
  if (tabId === undefined) return null;
  // 최상위 프레임이 frame 메시지를 보낼 일은 없다. 혹시 보내도 자기에게 되돌아가는 고리를 막는다
  if (sender.frameId === TOP_FRAME_ID) return null;

  return { tabId, frameId: TOP_FRAME_ID };
}
