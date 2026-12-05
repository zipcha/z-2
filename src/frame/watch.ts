// frame의 DOM 감시 (S3-1): 제타 화면이 바뀌면 다시 읽어서 알려 준다.
import type { Message } from '../shared/message';
import { readLog } from './parse';
import { SEL, WATCH_ATTRIBUTES } from './zeta-map';

/** 변화가 오면 이만큼 기다리며 모았다가 한 번 읽는다 (스트리밍 중엔 글자마다 변화가 온다) */
export const GATHER_MS = 50;

/**
 * 메시지 목록을 지켜보다가, 읽은 결과가 지난번과 다를 때만 onSnapshot을 부른다.
 * 시작하자마자 한 번 읽는다. 돌려주는 함수를 부르면 감시를 멈춘다.
 */
export function watchMessages(onSnapshot: (messages: Message[]) => void): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let lastJson: string | null = null;

  const readNow = () => {
    timer = null;
    // 제타가 목록 요소를 통째로 바꿔 끼울 수 있어서 매번 다시 찾는다
    const log = document.querySelector(SEL.log);
    if (!log) return;
    const messages = readLog(log);
    const json = JSON.stringify(messages);
    if (json === lastJson) return; // 바뀐 게 없으면 보내지 않는다
    lastJson = json;
    onSnapshot(messages);
  };

  // 이미 기다리는 중이면 새 변화는 그 한 번에 같이 담긴다
  const gather = () => {
    if (timer === null) timer = setTimeout(readNow, GATHER_MS);
  };

  // 목록만이 아니라 body 전체를 본다: 목록 요소가 바뀌거나 나중에 생겨도 놓치지 않게
  const observer = new MutationObserver(gather);
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: WATCH_ATTRIBUTES,
  });
  readNow();

  return () => {
    observer.disconnect();
    if (timer !== null) clearTimeout(timer);
  };
}
