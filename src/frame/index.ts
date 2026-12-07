// 대화 iframe(frame.pingpong.ai)에서 실행되는 content script.
// - 제타 화면이 바뀔 때마다 다시 읽어서 스냅샷을 background로 보낸다 (단위 03). background가 그걸 최상위 프레임(top)으로 넘긴다
// - top이 보낸 보내기 요청을 받아 제타 입력창으로 전송한다 (단위 05)
import { countMessages } from '../shared/count';
import { log } from '../shared/log';
import { isTopSend } from '../shared/protocol';
import { sendText } from './send';
import { watchMessages } from './watch';
import { WARM_FRAME_SUFFIX } from './zeta-map';

// 이 시간 안에 한 번도 못 읽으면 "목록을 못 찾았다"고 남기고 top에도 알린다 (조용히 실패하지 않기)
const NOT_FOUND_MS = 10_000;

// 같은 출처에 보조 iframe(`/v1/warm.html`)이 있다. 대화 iframe(`/v1/index.html`)에서만 동작한다 (docs/zeta-map.md 1절).
if (!location.pathname.endsWith(WARM_FRAME_SUFFIX)) {
  log('frame', { path: location.pathname });

  let sentAny = false;
  watchMessages((messages) => {
    // 처음 읽었을 때만 개수를 남긴다 (S2-8). 이후 변화는 top 로그에서 본다 (S3-5)
    if (!sentAny) log('frame read', countMessages(messages));
    sentAny = true;
    sendToTop({ type: 'z2:frame:snapshot', messages });
  });

  setTimeout(() => {
    if (sentAny) return;
    log('frame read', { error: 'log-not-found' });
    sendToTop({ type: 'z2:frame:not-found' });
  }, NOT_FOUND_MS);

  onTopMessage(async (msg) => {
    if (!isTopSend(msg)) return;
    const result = await sendText(document, msg.text);
    // 결과에도 보낸 글은 담지 않는다 (로그에 남지 않게)
    log('frame sent', result);
    sendToTop({ type: 'z2:frame:sent', ...result });
  });
}

function sendToTop(msg: { type: `z2:frame:${string}` } & Record<string, unknown>): void {
  try {
    // 받는 쪽이 없으면(확장을 막 새로고침해서 연결이 끊긴 경우 등) 실패한다. 다음 스냅샷이 다시 가므로 무시한다
    chrome.runtime.sendMessage(msg).catch(() => {});
  } catch {
    // 확장을 새로고침하면 예전 content script에서는 chrome.runtime 자체를 못 쓴다
  }
}

function onTopMessage(handler: (msg: unknown) => void): void {
  try {
    chrome.runtime.onMessage.addListener((msg) => {
      handler(msg);
    });
  } catch {
    // 위와 같은 이유
  }
}
