// 헬스체크 로그용 요약. frame(단위 02)과 top(단위 03)이 같이 쓴다.
// 개수와 글자 수만 담고, 텍스트는 절대 담지 않는다 (대화 내용은 로그에 남기지 않는다).
import type { Message } from './message';

/** 행, 내 메시지, 캐릭터 응답, 해설 블록, 상태별 개수 (S2-8) */
export function countMessages(messages: Message[]) {
  const char = messages.filter((m) => m.role === 'char');
  return {
    rows: messages.length,
    user: messages.length - char.length,
    char: char.length,
    narration: char.flatMap((m) => m.blocks).filter((b) => b.speaker === null).length,
    final: messages.filter((m) => m.state === 'final').length,
    pending: messages.filter((m) => m.state === 'pending').length,
    local: messages.filter((m) => m.state === 'local').length,
  };
}

/** 모든 조각의 글자 수 합. 생성 중인 답변이 늘어나는지 볼 때 쓴다 (S3-5) */
export function countChars(messages: Message[]): number {
  let total = 0;
  for (const message of messages) {
    for (const block of message.blocks) {
      for (const segment of block.segments) total += segment.text.length;
    }
  }
  return total;
}
