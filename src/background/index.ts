// background (service worker): iframe(frame.pingpong.ai)과 최상위 프레임(zeta-ai.io)은
// 출처가 달라 서로 직접 메시지를 주고받을 수 없어서, 여기서 받아 넘겨 준다 (S3-2).
// 어디로 보낼지는 route.ts가 정하고, 여기는 크롬 API를 부르기만 한다.
import { routeOf } from './route';

chrome.runtime.onMessage.addListener((msg, sender) => {
  const route = routeOf(msg, sender);
  if (!route) return;
  // 받는 쪽(top)이 아직 없으면(페이지 이동 중 등) 실패한다. 다음 스냅샷이 다시 오므로 무시한다
  chrome.tabs.sendMessage(route.tabId, msg, { frameId: route.frameId }).catch(() => {});
});
