// 최상위 프레임(zeta-ai.io)에서 실행되는 content script.
// - iframe이 보낸 스냅샷을 저장소에 모은다 (단위 03)
// - 대화방에서는 PiP 열기 버튼을 띄우고, PiP 창에 모은 대화를 그린다 (단위 04, 07)
// - PiP에서 입력한 글을 iframe으로 보내 달라고 요청한다 (단위 05)
import { countChars, countMessages } from '../shared/count';
import { log } from '../shared/log';
import { isFrameNotFound, isFrameSent, isFrameSnapshot, type TopSend } from '../shared/protocol';
import { roomIdFromPath } from '../shared/zeta-url';
import { createPipView } from './pip/view';
import { SLACK_THEME } from './pip/theme-slack';
import { openPipWindow, pipSupported } from './pip/window';
import { createStore } from './store';
import { loadChannel, saveChannel } from './settings';
import { createTypingTracker } from './typing';

/** 보내기 요청 뒤 이 시간 안에 결과가 안 오면 실패로 본다 (iframe이 없거나 연결이 끊긴 경우) */
const SEND_TIMEOUT_MS = 3000;
/** 제타는 페이지를 새로 불러오지 않고 대화방을 옮기므로, 버튼을 보일지 주기적으로 확인한다 */
const ROOM_CHECK_MS = 1000;

log('top', { room: roomIdFromPath(location.pathname) !== null });

// 헬스체크용 표식: 페이지 쪽에서도 확장이 붙었는지 확인할 수 있게 한다.
document.documentElement.dataset.z2 = 'top';

const store = createStore();
const typing = createTypingTracker();
let notFound = false;
// 사용자가 바꾼 채널 이름. PiP는 클릭 직후 열어야 해서(사용자 활성화) 미리 읽어 둔다
let channel: string | undefined;
void loadChannel().then((saved) => (channel = saved));
let lastLine = '';

let pip: { win: Window; view: ReturnType<typeof createPipView> } | null = null;
let recheckTimer: ReturnType<typeof setTimeout> | undefined;
let sendTimer: ReturnType<typeof setTimeout> | undefined;

/** PiP 창을 지금 저장소 내용으로 다시 그린다. "입력 중"이 시간이 지나 바뀔 수 있으면 그때 한 번 더 그린다 */
function render(): void {
  const messages = store.list();
  const room = store.room();
  const state = typing.update(messages, Date.now(), room);
  clearTimeout(recheckTimer);
  if (state.recheckInMs !== null) recheckTimer = setTimeout(render, state.recheckInMs + 10);
  pip?.view.update({ messages, typing: state.typing, notFound, room });
}

chrome.runtime.onMessage.addListener((msg) => {
  if (isFrameSnapshot(msg)) {
    notFound = false;
    store.apply(roomIdFromPath(location.pathname), msg.messages);
    logSync();
    render();
  } else if (isFrameNotFound(msg)) {
    notFound = true;
    render();
  } else if (isFrameSent(msg)) {
    clearTimeout(sendTimer);
    pip?.view.sendResult(msg.ok);
  }
});

/** 헬스체크 (S3-5): 개수와 글자 수만. 바뀌었을 때만 남긴다 */
function logSync(): void {
  const list = store.list();
  const line = { ...countMessages(list), chars: countChars(list) };
  const json = JSON.stringify(line);
  if (json !== lastLine) {
    lastLine = json;
    log('top sync', line);
  }
}

function requestSend(text: string): void {
  const msg: TopSend = { type: 'z2:top:send', text };
  clearTimeout(sendTimer);
  sendTimer = setTimeout(() => pip?.view.sendResult(false), SEND_TIMEOUT_MS);
  try {
    chrome.runtime.sendMessage(msg).catch(() => pip?.view.sendResult(false));
  } catch {
    // 확장을 새로고침해서 이 스크립트가 끊긴 경우
    pip?.view.sendResult(false);
  }
}

async function openPip(): Promise<void> {
  if (pip) return;
  try {
    const win = await openPipWindow(channel ?? SLACK_THEME.channel, () => {
      pip = null;
      log('pip', { open: false });
    });
    if (!win) return;
    const view = createPipView(win.document, {
      onSend: requestSend,
      channel,
      onRename: (next) => {
        channel = next;
        saveChannel(next);
      },
    });
    pip = { win, view };
    log('pip', { open: true });
    render();
  } catch (e) {
    log('pip', { error: e instanceof Error ? e.name : 'unknown' });
  }
}

// ---- PiP 열기 버튼: 대화방에서만 보인다 ----
if (pipSupported()) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = '메신저로 보기';
  button.title = 'z-2: 이 대화를 작은 창으로 띄우기';
  Object.assign(button.style, {
    position: 'fixed',
    right: '16px',
    bottom: '96px',
    zIndex: '2147483647',
    padding: '8px 12px',
    border: '0',
    borderRadius: '8px',
    background: '#4a154b',
    color: '#fff',
    font: '600 13px sans-serif',
    cursor: 'pointer',
    opacity: '0.85',
  });
  button.addEventListener('click', () => void openPip());
  document.documentElement.append(button);

  const syncButton = () => {
    button.style.display = roomIdFromPath(location.pathname) ? 'block' : 'none';
  };
  syncButton();
  setInterval(syncButton, ROOM_CHECK_MS);
}
