// Slack풍 화면의 아이콘 (단위 07). 확장 안에 고정된 SVG라서 innerHTML로 넣어도 된다.
// 대화 텍스트는 절대 여기로 오지 않는다 (대화 텍스트는 textContent로만).

const svg = (path: string, size = 16) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;

export const ICONS = {
  // 헤더
  star: svg('<path d="M10 2.8l2.2 4.6 5 .6-3.7 3.5.9 5-4.4-2.4-4.4 2.4.9-5L2.8 8l5-.6z"/>', 18),
  chevron: svg('<path d="M6 8l4 4 4-4"/>', 12),
  person: svg('<circle cx="10" cy="6.8" r="3.3"/><path d="M3.8 17a6.2 6.2 0 0112.4 0z"/>', 16),
  headphones: svg('<path d="M3.5 13v-2.5a6.5 6.5 0 0113 0V13"/><rect x="3" y="12" width="3.5" height="5" rx="1.2"/><rect x="13.5" y="12" width="3.5" height="5" rx="1.2"/>', 16),
  bell: svg('<path d="M5 13.5V9a5 5 0 0110 0v4.5l1.5 1.5h-13z"/><path d="M8.3 17a1.8 1.8 0 003.4 0"/>', 18),
  search: svg('<circle cx="9" cy="9" r="5.5"/><path d="M13 13l4 4"/>', 18),
  kebab: '<svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="10" cy="4.5" r="1.4"/><circle cx="10" cy="10" r="1.4"/><circle cx="10" cy="15.5" r="1.4"/></svg>',
  messageFilled: '<svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M10 2.5c4.4 0 8 3.1 8 7s-3.6 7-8 7c-1 0-2-.2-2.9-.5L3 17.5l1.2-3.3A6.6 6.6 0 012 9.5c0-3.9 3.6-7 8-7z"/></svg>',
  canvas: svg('<rect x="3.5" y="3.5" width="13" height="13" rx="2.5"/><path d="M7 8h6M7 11h4"/>', 14),
  plus: svg('<path d="M10 4.5v11M4.5 10h11"/>', 16),
  // 입력창 서식 줄
  link: svg('<path d="M8.5 11.5a3 3 0 004.2 0l2.3-2.3a3 3 0 00-4.2-4.2l-.8.8"/><path d="M11.5 8.5a3 3 0 00-4.2 0L5 10.8a3 3 0 004.2 4.2l.8-.8"/>'),
  olist: svg('<path d="M9 5.5h8M9 10h8M9 14.5h8M3.5 4.5l1-.5v3M3.3 12.5a1 1 0 011.9.3c0 .8-2 1.6-2 2.2h2"/>'),
  ulist: svg('<path d="M8 5.5h9M8 10h9M8 14.5h9"/><circle cx="4" cy="5.5" r=".7" fill="currentColor"/><circle cx="4" cy="10" r=".7" fill="currentColor"/><circle cx="4" cy="14.5" r=".7" fill="currentColor"/>'),
  quote: svg('<path d="M4 4v12M8 6h9M8 10h9M8 14h6"/>'),
  code: svg('<path d="M7.5 6L3.5 10l4 4M12.5 6l4 4-4 4"/>'),
  codeBlock: svg('<rect x="3" y="4" width="14" height="12" rx="2"/><path d="M8 8l-2 2 2 2M12 8l2 2-2 2"/>'),
  // 입력창 도구 줄
  emoji: svg('<circle cx="10" cy="10" r="7"/><path d="M7.2 11.8a3.4 3.4 0 005.6 0"/><circle cx="7.7" cy="8.3" r=".6" fill="currentColor"/><circle cx="12.3" cy="8.3" r=".6" fill="currentColor"/>', 18),
  at: svg('<circle cx="10" cy="10" r="3"/><path d="M13 10v1.3a2.2 2.2 0 004.4 0V10a7.4 7.4 0 10-3 6"/>', 18),
  video: svg('<rect x="2.5" y="5.5" width="10.5" height="9" rx="2"/><path d="M13 9l4.5-2.5v7L13 11"/>', 18),
  mic: svg('<rect x="7.5" y="3" width="5" height="9" rx="2.5"/><path d="M4.8 9.5a5.2 5.2 0 0010.4 0M10 14.7V17"/>', 18),
  slash: svg('<rect x="3.5" y="3.5" width="13" height="13" rx="2.5"/><path d="M11.8 6.5l-3.6 7"/>', 18),
  send: '<svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M2.6 2.7a.8.8 0 011-.9l14 7.4a.9.9 0 010 1.6l-14 7.4a.8.8 0 01-1.1-1l2.2-6.4 6.8-.8-6.8-.8z"/></svg>',
} as const;
