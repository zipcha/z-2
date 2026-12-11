// "입력 중…" 판단 (단위 04). 제타의 로딩 표시는 평소에도 떠 있어서 못 쓰고(docs/zeta-map.md 2절),
// 마지막 메시지의 상태와 "마지막으로 바뀐 시각"으로 판단한다. 시각은 밖에서 받아서 테스트할 수 있게 한다.
import { countChars } from '../shared/count';
import type { Message } from '../shared/message';

/** 생성 중인 답변의 글자 수가 이 시간 동안 안 바뀌면 다 쓴 것으로 본다 (스파이크와 같은 값) */
export const QUIET_MS = 1500;

/** 내 메시지가 확정된 뒤 답변 행이 생기기까지 기다려 주는 시간. 실제로는 약 1.5초 (zeta-map.md 3절 #12) */
export const REPLY_WAIT_MS = 5000;

export type Typing = {
  typing: boolean;
  /** 이 시간(ms) 뒤에 다시 물어보면 답이 바뀔 수 있다. 바뀔 일이 없으면 null */
  recheckInMs: number | null;
};

export function createTypingTracker() {
  let lastSignature: string | null = null;
  // 처음 본 상태는 "방금 바뀐 것"이 아니다: PiP를 열자마자 예전 메시지를 보고 입력 중이라고 하지 않게
  let changedAt = -Infinity;
  let lastRoom: string | null = null;

  return {
    /** room: 지금 대화방. 방이 바뀌면 처음 연 것처럼 본다 (다른 방의 마지막 메시지와 비교하지 않게) */
    update(messages: Message[], now: number, room: string | null = null): Typing {
      if (room !== lastRoom) {
        lastRoom = room;
        lastSignature = null;
        changedAt = -Infinity;
      }
      const last = messages[messages.length - 1];
      if (!last) return { typing: false, recheckInMs: null };

      const signature = `${last.index}:${last.key}:${countChars([last])}`;
      if (lastSignature !== null && signature !== lastSignature) changedAt = now;
      lastSignature = signature;

      const since = now - changedAt;
      // 보낸 직후: 아직 제타가 받는 중
      if (last.role === 'user' && last.state === 'pending') return { typing: true, recheckInMs: null };
      // 확정된 내 메시지 뒤에 답변 행이 아직 안 생김
      if (last.role === 'user' && since < REPLY_WAIT_MS) return { typing: true, recheckInMs: REPLY_WAIT_MS - since };
      // 답변이 늘어나는 중
      if (last.role === 'char' && last.state === 'local' && since < QUIET_MS) return { typing: true, recheckInMs: QUIET_MS - since };
      return { typing: false, recheckInMs: null };
    },
  };
}
