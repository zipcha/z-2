// 제타 대화 iframe의 구조 규칙을 모은 곳. 제타 셀렉터와 상수는 이 파일에만 둔다 (S2-1).
// 바꿀 때는 docs/zeta-map.md 2절도 같이 고친다.

import type { Message } from '../shared/message';

export const SEL = {
  /** 메시지 목록 (스크롤 영역) */
  log: '[role="log"]',
  /** 메시지 한 줄 (가상 스크롤 행). 맨 위 안내 줄은 대화가 아니라서 뺀다 */
  row: '[data-key]:not([data-key="first-guide"])',
  /** 내 메시지 말풍선. 이게 있으면 내 행이다 */
  userBubble: '.bg-bubble-user',
  /** 재생성 답변 중 지금 보이는 카드 */
  activeSlide: '.swiper-slide-active',
  /** 말풍선 본문 하나 = 블록 하나 */
  body: '.chat',
  /** 화자 이름 */
  speaker: 'span.caption1',
  /** 완성된 본문의 문단 */
  paragraph: 'p',
} as const;

/** 완성된 본문에서 상황 묘사를 감싸는 태그 (원문의 `*...*`) */
export const ACTION_TAG = 'EM';

/** 아직 렌더링되지 않은 원문에서 상황 묘사를 감싸는 기호 */
export const ACTION_MARK = '*';

/**
 * 본문(.chat)에서 위로 몇 단계까지 올라가며 화자 이름을 찾을지.
 * 2026-12-03 기준: 인물 말풍선은 3단계 위에 이름이 있고, 해설 블록은 3단계 안에 이름이 없다.
 * DOM이 바뀌면 가장 먼저 깨질 수 있는 숫자다.
 */
export const SPEAKER_MAX_UP = 3;

/** data-key 접두사 → 메시지 상태 (docs/zeta-map.md "행 키의 변화") */
export const KEY_PREFIXES: ReadonlyArray<readonly [string, Message['state']]> = [
  ['message-', 'final'],
  ['pending-user-', 'pending'],
  ['local-reply-', 'local'],
];

/** 대화 내용이 없는 보조 iframe의 경로 끝 (docs/zeta-map.md 1절) */
export const WARM_FRAME_SUFFIX = '/warm.html';
