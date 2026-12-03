// 테스트용 가짜 제타 DOM (fixture).
// 실제 제타 DOM을 복사하지 않고 손으로 쓴다. 태그, data-* 속성, 클래스 구조만 실제와 같고
// 텍스트는 "대사1", "묘사1", "인물A" 같은 가짜다 (대화 내용을 저장소에 남기지 않는다).
// 구조의 근거: docs/zeta-map.md 2절, 2026-12-02~03 렌더링된 DOM 관찰.

/**
 * 내 메시지 행.
 * .chat → 말풍선(1) → div.relative(2) → div.flex-col(3)에 화자 이름(span.caption1)이 있다.
 */
export function userRow(index: number, key: string, chatHtml: string, name = '나'): string {
  return `
<div data-index="${index}" data-key="${key}" class="absolute top-0 left-0 flex w-full flex-col">
  <div class="relative flex flex-col">
    <div class="ml-auto flex flex-row items-start gap-1.5 py-2 pr-2">
      <div class="flex min-w-0 flex-col items-end gap-1">
        <span class="caption1 text-primary-200/70">${name}</span>
        <div class="relative flex min-w-0 flex-row self-end">
          <div class="flex w-fit flex-col px-3 py-2 self-end rounded-l-xl bg-bubble-user message-context-menu-trigger">
            <div class="chat [overflow-wrap:anywhere] whitespace-pre-wrap text-white">${chatHtml}</div>
          </div>
        </div>
      </div>
      <button type="button" class="shrink-0"><img class="size-8 rounded-full"></button>
    </div>
  </div>
</div>`;
}

/**
 * 캐릭터 쪽 인물 말풍선 블록 하나.
 * .chat → 말풍선(1) → div.relative(2) → div.flex-col(3)에 화자 이름이 있다.
 */
export function speakerBlock(name: string, chatHtml: string): string {
  return `
<div class="relative flex flex-col">
  <div class="flex flex-row items-start gap-1.5 py-2 pr-[72px] pl-2">
    <button type="button" class="shrink-0"><img class="size-8 rounded-full"></button>
    <div class="flex min-w-0 flex-col gap-1">
      <div class="flex min-w-0 flex-row items-center gap-1">
        <span class="min-w-0 caption1 wrap-break-word text-white/70">${name}</span>
      </div>
      <div class="relative min-w-0 self-start">
        <div class="flex w-fit flex-col px-3 py-2 self-start rounded-r-xl bg-gray-sub1 message-context-menu-trigger">
          <div class="[overflow-wrap:anywhere] whitespace-pre-wrap text-white chat">${chatHtml}</div>
        </div>
      </div>
    </div>
  </div>
</div>`;
}

/**
 * 캐릭터 쪽 해설 블록 하나 (≡ 아이콘, 말풍선 없음). 2026-12-03 인트로 해설 행에서 본 구조.
 * .chat → div.flex-col(1) → 메뉴가 붙는 상자(2) → div.flex-row(3). 3단계 안에 화자 이름이 없다.
 */
export function narrationBlock(chatHtml: string): string {
  return `
<div class="relative flex flex-col">
  <div class="flex flex-row items-start px-2 py-3">
    <div class="flex flex-row gap-2 rounded-12 p-2 pr-0 bg-gray-main message-context-menu-trigger">
      <svg class="size-4"></svg>
      <div class="flex flex-[0_1_auto] flex-col">
        <div class="chat [overflow-wrap:anywhere] whitespace-pre-wrap text-gray-200">${chatHtml}</div>
      </div>
      <div class="pointer-events-none shrink-0 self-end"><svg></svg></div>
    </div>
  </div>
</div>`;
}

/**
 * swiper 없이 완성된 캐릭터 쪽 행. 대화방 맨 위의 인트로(에피소드 시작 장면) 해설이 이렇다.
 * 재생성할 수 없는 메시지라 카드(슬라이드)가 없는 것으로 보인다.
 */
export function plainCharRow(index: number, key: string, blocks: string): string {
  return `
<div data-index="${index}" data-key="${key}" class="absolute top-0 left-0 flex w-full flex-col">${blocks}</div>`;
}

/**
 * 완성된 캐릭터 응답 행. 블록들은 swiper의 슬라이드 안에 있다.
 * slides[activeIndex]에만 .swiper-slide-active가 붙는다 (재생성 답변 = 다른 슬라이드).
 */
export function charRow(index: number, key: string, slides: string[], activeIndex = 0): string {
  const slideHtml = slides
    .map((blocks, i) => `<div class="swiper-slide${i === activeIndex ? ' swiper-slide-active' : ''}">${blocks}</div>`)
    .join('');
  return `
<div data-index="${index}" data-key="${key}" class="absolute top-0 left-0 flex w-full flex-col">
  <div class="relative flex flex-col">
    <div class="relative"><div><div>
      <section class="relative flex flex-row">
        <div class="swiper swiper-initialized swiper-horizontal swiper-autoheight">
          <div class="swiper-wrapper">${slideHtml}</div>
        </div>
      </section>
    </div></div></div>
  </div>
</div>`;
}

/**
 * 생성 중인 캐릭터 응답 행 (local-reply-). 아직 swiper가 없고 블록이 행 안에 바로 있다.
 */
export function streamingRow(index: number, key: string, blocks: string): string {
  return `
<div data-index="${index}" data-key="${key}" class="absolute top-0 left-0 flex w-full flex-col">
  <div class="relative flex flex-col">${blocks}</div>
</div>`;
}

/** 목록 맨 위의 안내 줄 ("답변은 모두 AI가 생성한 내용이에요") */
export function firstGuideRow(): string {
  return `
<div data-index="0" data-key="first-guide" class="absolute top-0 left-0 flex w-full flex-col">
  <div class="flex flex-row justify-center pt-3">
    <div class="relative flex flex-row items-center gap-1 rounded-full body12 text-white/70"><svg></svg>안내</div>
  </div>
</div>`;
}

/** 메시지 목록. 가상 스크롤이라 행의 DOM 순서는 data-index 순서와 다를 수 있다 */
export function chatLog(rows: string): string {
  return `
<div role="log" aria-label="Chat messages" class="flex flex-1 flex-col-reverse overflow-y-auto">
  <div class="relative mb-auto w-full shrink-0">${rows}</div>
</div>`;
}

/** HTML을 문서에 붙이고 첫 번째 요소를 돌려준다 */
export function mount(html: string): HTMLElement {
  document.body.innerHTML = html.trim();
  return document.body.firstElementChild as HTMLElement;
}
