// 대화 iframe(frame.pingpong.ai)에서 실행되는 content script.
// 지금은 제타 DOM을 한 번 읽어서 개수만 로그로 남긴다 (헬스체크, S2-8).
// DOM 변화 감시와 PiP로 보내기는 단위 03에서 한다.
import { log } from '../shared/log';
import { countMessages, readLog } from './parse';
import { SEL, WARM_FRAME_SUFFIX } from './zeta-map';

// 메시지 목록이 그려질 때까지 기다리는 간격과 최대 횟수 (250ms × 40 = 10초)
const WAIT_MS = 250;
const MAX_TRIES = 40;

// 같은 출처에 보조 iframe(`/v1/warm.html`)이 있다. 대화 iframe(`/v1/index.html`)에서만 동작한다 (docs/zeta-map.md 1절).
if (!location.pathname.endsWith(WARM_FRAME_SUFFIX)) {
  log('frame', { path: location.pathname });
  readWhenReady(0);
}

/** 목록과 행이 생기면 한 번 읽고, 끝내 안 생기면 조용히 넘어가지 않고 이유를 남긴다 */
function readWhenReady(tries: number): void {
  const chatLog = document.querySelector(SEL.log);
  const hasRows = chatLog !== null && chatLog.querySelector(SEL.row) !== null;

  if (chatLog && hasRows) {
    log('frame read', countMessages(readLog(chatLog)));
    return;
  }
  if (tries >= MAX_TRIES) {
    log('frame read', { error: chatLog ? 'no-rows' : 'log-not-found' });
    return;
  }
  setTimeout(() => readWhenReady(tries + 1), WAIT_MS);
}
