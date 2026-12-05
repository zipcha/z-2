import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Message } from '../shared/message';
import { chatLog, mount, speakerBlock, streamingRow, userRow } from './fixtures';
import { GATHER_MS, watchMessages } from './watch';

// 가짜 시계: 실제로 50ms를 기다리지 않고 "시간이 지났다"고 정해 준다.
// MutationObserver 알림은 마이크로태스크로 오기 때문에 advanceTimersByTimeAsync로 그것까지 처리한다.
let snapshots: Message[][];
let stop: () => void;

beforeEach(() => {
  vi.useFakeTimers();
  snapshots = [];
});
afterEach(() => {
  stop?.();
  vi.useRealTimers();
});

function start() {
  stop = watchMessages((messages) => snapshots.push(messages));
}

describe('watchMessages', () => {
  it('시작하자마자 한 번 읽어서 보낸다', () => {
    mount(chatLog(userRow(1, 'message-MESSAGE-1001-aaaa', '대사1')));
    start();
    expect(snapshots).toHaveLength(1);
    expect(snapshots[0].map((m) => m.index)).toEqual([1]);
  });

  it('짧은 사이의 변화 여러 번을 모아서 한 번만 보낸다 (S3-1)', async () => {
    mount(chatLog(streamingRow(3, 'local-reply-1', speakerBlock('인물A', '대'))));
    start();
    const chat = document.querySelector('.chat')!;
    // 스트리밍처럼 10ms 간격으로 글자가 늘어난다 (MutationObserver 알림도 3번 따로 온다)
    chat.textContent = '대사';
    await vi.advanceTimersByTimeAsync(10);
    chat.textContent = '대사가';
    await vi.advanceTimersByTimeAsync(10);
    chat.textContent = '대사가 늘어남';
    await vi.advanceTimersByTimeAsync(GATHER_MS);
    expect(snapshots).toHaveLength(2); // 시작 때 1번 + 모은 1번
    expect(snapshots[1][0].blocks[0].segments[0].text).toBe('대사가 늘어남');
  });

  it('읽은 결과가 같으면 보내지 않는다 (S3-1)', async () => {
    mount(chatLog(userRow(1, 'message-MESSAGE-1001-aaaa', '대사1')));
    start();
    // 대화와 상관없는 속성 변화: 감시에는 걸리지만 읽은 결과는 그대로다
    document.querySelector('[role="log"]')!.classList.add('scrolling');
    await vi.advanceTimersByTimeAsync(GATHER_MS);
    expect(snapshots).toHaveLength(1);
  });

  it('키가 바뀌면(전송 중 → 완료) 다시 보낸다', async () => {
    mount(chatLog(userRow(1, 'pending-user-abcd', '대사1')));
    start();
    document.querySelector<HTMLElement>('[data-key]')!.dataset.key = 'message-MESSAGE-1001-aaaa';
    await vi.advanceTimersByTimeAsync(GATHER_MS);
    expect(snapshots.map((s) => s[0].state)).toEqual(['pending', 'final']);
  });

  it('목록이 아직 없으면 기다렸다가, 생기면 보낸다', async () => {
    mount('<div id="app"></div>');
    start();
    expect(snapshots).toHaveLength(0);
    document.getElementById('app')!.innerHTML = chatLog(userRow(1, 'message-MESSAGE-1001-aaaa', '대사1'));
    await vi.advanceTimersByTimeAsync(GATHER_MS);
    expect(snapshots).toHaveLength(1);
  });

  it('멈추면 더 이상 보내지 않는다', async () => {
    mount(chatLog(userRow(1, 'message-MESSAGE-1001-aaaa', '대사1')));
    start();
    stop();
    document.querySelector('.chat')!.textContent = '바뀐 대사';
    await vi.advanceTimersByTimeAsync(GATHER_MS);
    expect(snapshots).toHaveLength(1);
  });
});
