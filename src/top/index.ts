// 최상위 프레임(zeta-ai.io)에서 실행되는 content script.
// iframe이 보낸 스냅샷을 저장소에 모은다 (단위 03). 단위 04에서 이 목록으로 PiP를 그린다.
import { countChars, countMessages } from '../shared/count';
import { log } from '../shared/log';
import { isFrameSnapshot } from '../shared/protocol';
import { roomIdFromPath } from '../shared/zeta-url';
import { createStore } from './store';

log('top', { room: roomIdFromPath(location.pathname) !== null });

// 헬스체크용 표식: 페이지 쪽에서도 확장이 붙었는지 확인할 수 있게 한다.
document.documentElement.dataset.z2 = 'top';

const store = createStore();
let lastLine = '';

chrome.runtime.onMessage.addListener((msg) => {
  if (!isFrameSnapshot(msg)) return;
  // 제타는 페이지를 새로 불러오지 않고 대화방을 옮기므로, 받을 때마다 지금 주소의 방을 확인한다
  store.apply(roomIdFromPath(location.pathname), msg.messages);

  // 헬스체크 (S3-5): 개수와 글자 수만. 바뀌었을 때만 남긴다
  const list = store.list();
  const line = { ...countMessages(list), chars: countChars(list) };
  const json = JSON.stringify(line);
  if (json !== lastLine) {
    lastLine = json;
    log('top sync', line);
  }
});
