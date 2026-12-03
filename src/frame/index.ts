// 대화 iframe(frame.pingpong.ai)에서 실행되는 content script.
// 앞으로 제타 DOM을 읽고 메시지를 전송하는 쪽이다. 지금은 실행됐다는 흔적만 남긴다.
import { log } from '../shared/log';
import { WARM_FRAME_SUFFIX } from './zeta-map';

// 같은 출처에 보조 iframe(`/v1/warm.html`)이 있다. 대화 iframe(`/v1/index.html`)에서만 동작한다 (docs/zeta-map.md 1절).
if (!location.pathname.endsWith(WARM_FRAME_SUFFIX)) {
  log('frame', { path: location.pathname });
}
