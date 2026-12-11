// top 저장소: frame이 보낸 스냅샷을 data-index별로 모아 둔다 (S3-3, S3-4).
// 메모리에만 있고 디스크에 저장하지 않는다. 크롬 API를 쓰지 않아서 그대로 테스트할 수 있다.
import type { Message } from '../shared/message';

export function createStore() {
  let roomId: string | null = null;
  // 키(data-key)가 아니라 칸 번호(data-index)로 모은다.
  // 키는 전송 중 → 완료 사이에 바뀌지만 칸 번호는 그대로라서, 같은 메시지가 두 번 들어가지 않는다.
  const byIndex = new Map<number, Message>();

  return {
    /**
     * 스냅샷 하나를 반영한다.
     * - 대화방이 바뀌었으면 전부 비우고 새로 시작한다 (S3-4)
     * - 같은 칸은 새 내용으로 바꾼다 (S3-3)
     * - 스냅샷에 없는 칸은 지우지 않는다. 가상 스크롤로 화면 밖에 나갔을 뿐이다 (S3-4)
     */
    apply(nextRoomId: string | null, messages: Message[]): void {
      if (nextRoomId !== roomId) {
        byIndex.clear();
        roomId = nextRoomId;
      }
      for (const message of messages) byIndex.set(message.index, message);
    },

    /** 지금 모으고 있는 대화방. 화면과 "입력 중" 판단이 방이 바뀐 걸 알아채는 데 쓴다 */
    room(): string | null {
      return roomId;
    },

    /** 모아 둔 메시지 전부, 칸 번호 순 */
    list(): Message[] {
      return [...byIndex.values()].sort((a, b) => a.index - b.index);
    },
  };
}
