// frame의 보내기 (단위 05, FR-7): PiP에서 받은 글을 제타 입력창에 넣고 전송 버튼을 누른다.
import { SEL, SEND_SETTLE_MS } from './zeta-map';

export type SendResult = { ok: true } | { ok: false; reason: 'textarea-not-found' | 'send-button-unavailable' };

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * 제타 입력창에 text를 넣고 전송한다.
 *
 * `textarea.value = text`만 하면 제타(React)는 바뀐 줄 모른다. React는 value 속성을 자기 것으로 바꿔치기해서
 * "마지막으로 본 값"을 기억하기 때문이다. 그래서 브라우저 원래의 value setter로 값을 넣고,
 * 사용자가 친 것처럼 input 이벤트를 보낸다 (docs/zeta-map.md 3절 #11, 스파이크로 확인).
 */
export async function sendText(doc: Document, text: string): Promise<SendResult> {
  const textarea = doc.querySelector<HTMLTextAreaElement>(SEL.textarea);
  if (!textarea) return { ok: false, reason: 'textarea-not-found' };

  const view = doc.defaultView ?? window;
  const nativeSetter = Object.getOwnPropertyDescriptor(view.HTMLTextAreaElement.prototype, 'value')?.set;
  textarea.focus();
  if (nativeSetter) nativeSetter.call(textarea, text);
  else textarea.value = text;
  textarea.dispatchEvent(new view.Event('input', { bubbles: true }));

  // React가 상태를 바꾸고 버튼을 활성화할 때까지 잠깐 기다린다
  await wait(SEND_SETTLE_MS);

  const button = doc.querySelector<HTMLButtonElement>(SEL.sendButton);
  if (!button || button.disabled || button.getAttribute('aria-disabled') === 'true') {
    return { ok: false, reason: 'send-button-unavailable' };
  }
  button.click();
  return { ok: true };
}
