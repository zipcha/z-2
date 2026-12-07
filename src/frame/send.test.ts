import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sendText } from './send';
import { SEND_SETTLE_MS } from './zeta-map';

// 제타 입력창 묶음의 구조만 흉내 낸다 (docs/zeta-map.md 2절)
function mountComposer({ disabled = false } = {}) {
  document.body.innerHTML = `
<div data-testid="composer-input-box">
  <textarea name="message"></textarea>
  <button data-testid="chat-send-button" ${disabled ? 'disabled' : ''}></button>
</div>`;
  return {
    textarea: document.querySelector('textarea')!,
    button: document.querySelector('button')!,
  };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('sendText', () => {
  it('입력창에 글을 넣고 input 이벤트를 보낸 뒤, 잠시 후 전송 버튼을 누른다', async () => {
    const { textarea, button } = mountComposer();
    const events: string[] = [];
    textarea.addEventListener('input', () => events.push(`input:${textarea.value}`));
    button.addEventListener('click', () => events.push('click'));

    const result = sendText(document, '대사1');
    expect(events).toEqual(['input:대사1']); // 버튼은 아직 안 눌렀다
    await vi.advanceTimersByTimeAsync(SEND_SETTLE_MS);

    expect(await result).toEqual({ ok: true });
    expect(events).toEqual(['input:대사1', 'click']);
  });

  it('입력창이 없으면 실패 이유를 돌려준다', async () => {
    document.body.innerHTML = '';
    expect(await sendText(document, '대사1')).toEqual({ ok: false, reason: 'textarea-not-found' });
  });

  it('전송 버튼이 비활성이면 누르지 않고 실패 이유를 돌려준다', async () => {
    const { button } = mountComposer({ disabled: true });
    const click = vi.fn();
    button.addEventListener('click', click);

    const result = sendText(document, '대사1');
    await vi.advanceTimersByTimeAsync(SEND_SETTLE_MS);

    expect(await result).toEqual({ ok: false, reason: 'send-button-unavailable' });
    expect(click).not.toHaveBeenCalled();
  });
});
