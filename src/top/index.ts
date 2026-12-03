// 최상위 프레임(zeta-ai.io)에서 실행되는 content script.
// 앞으로 PiP 창을 여는 쪽이다. 지금은 실행됐다는 흔적만 남긴다.
import { log } from '../shared/log';
import { roomIdFromPath } from '../shared/zeta-url';

const roomId = roomIdFromPath(location.pathname);
log('top', { room: roomId !== null });

// 헬스체크용 표식: 페이지 쪽에서도 확장이 붙었는지 확인할 수 있게 한다.
document.documentElement.dataset.z2 = 'top';
