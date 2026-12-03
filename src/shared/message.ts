// 제타 대화 한 줄을 확장 안에서 다루는 데이터 모양.
// frame(읽는 쪽)과 PiP(그리는 쪽)가 같이 쓰므로 shared에 둔다 (docs/zstack/02-dom-parser.md).

/** 대사(`speech`) 또는 상황 묘사(`action`) 한 조각. */
export type Segment = { kind: 'speech' | 'action'; text: string };

/** 한 행 안의 덩어리 하나. 인물 말풍선이면 speaker에 이름, 해설(≡)이면 null. */
export type Block = { speaker: string | null; segments: Segment[] };

export type Message = {
  /** data-index. 순서와 누적의 기준 */
  index: number;
  /** data-key. 상태에 따라 바뀐다 */
  key: string;
  /** 키 접두사로 정한다: message- → final, pending-user- → pending, local-reply- → local */
  state: 'final' | 'pending' | 'local';
  role: 'user' | 'char';
  blocks: Block[];
};
