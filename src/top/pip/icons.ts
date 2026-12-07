// Slack풍 화면의 아이콘 (단위 07). 확장 안에 고정된 SVG라서 innerHTML로 넣어도 된다.
// 대화 텍스트는 절대 여기로 오지 않는다 (대화 텍스트는 textContent로만).

const svg = (path: string, size = 16) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;

export const ICONS = {
  chevron: svg('<path d="M6 8l4 4 4-4"/>', 14),
  headphones: svg('<path d="M3.5 13v-2.5a6.5 6.5 0 0113 0V13"/><rect x="3" y="12" width="3.5" height="5" rx="1.2"/><rect x="13.5" y="12" width="3.5" height="5" rx="1.2"/>'),
  message: svg('<path d="M4 4.5h12a1 1 0 011 1v7a1 1 0 01-1 1H9l-3.5 3v-3H4a1 1 0 01-1-1v-7a1 1 0 011-1z"/>', 14),
  plus: svg('<path d="M10 4.5v11M4.5 10h11"/>', 14),
  link: svg('<path d="M8.5 11.5a3 3 0 004.2 0l2.3-2.3a3 3 0 00-4.2-4.2l-.8.8"/><path d="M11.5 8.5a3 3 0 00-4.2 0L5 10.8a3 3 0 004.2 4.2l.8-.8"/>'),
  list: svg('<path d="M8 5.5h8M8 10h8M8 14.5h8"/><circle cx="4.5" cy="5.5" r=".6" fill="currentColor"/><circle cx="4.5" cy="10" r=".6" fill="currentColor"/><circle cx="4.5" cy="14.5" r=".6" fill="currentColor"/>'),
  code: svg('<path d="M7.5 6L3.5 10l4 4M12.5 6l4 4-4 4"/>'),
  plusCircle: svg('<circle cx="10" cy="10" r="7"/><path d="M10 6.8v6.4M6.8 10h6.4"/>', 18),
  emoji: svg('<circle cx="10" cy="10" r="7"/><path d="M7.2 11.8a3.4 3.4 0 005.6 0"/><circle cx="7.7" cy="8.3" r=".6" fill="currentColor"/><circle cx="12.3" cy="8.3" r=".6" fill="currentColor"/>', 18),
  mic: svg('<rect x="7.5" y="3" width="5" height="9" rx="2.5"/><path d="M4.8 9.5a5.2 5.2 0 0010.4 0M10 14.7V17"/>', 18),
  send: '<svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M2.6 2.7a.8.8 0 011-.9l14 7.4a.9.9 0 010 1.6l-14 7.4a.8.8 0 01-1.1-1l2.2-6.4 6.8-.8-6.8-.8z"/></svg>',
} as const;
