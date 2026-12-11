// background (service worker): iframe(frame.pingpong.ai)과 최상위 프레임(zeta-ai.io)은
// 출처가 달라 서로의 화면(DOM)을 읽을 수 없어서, 여기서 받아 넘겨 준다 (S3-2, 단위 05).
// 어디로 보낼지는 route.ts가 정하고, 여기는 크롬 API를 부르기만 한다.
import { routeOf } from './route';

chrome.runtime.onMessage.addListener((msg, sender) => {
  const route = routeOf(msg, sender);
  if (!route) return;
  // 받는 쪽이 아직 없으면(페이지 이동 중 등) 실패한다. 스냅샷은 다음 것이 다시 오므로 무시한다
  const options = route.frameId === undefined ? {} : { frameId: route.frameId };
  chrome.tabs.sendMessage(route.tabId, msg, options).catch(() => {});
});
