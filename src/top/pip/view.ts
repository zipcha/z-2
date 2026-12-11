// PiP 창의 화면 (단위 04 FR-4·5·6, 05 FR-7, 07 테마).
// 문서(document)를 받아서 그 안에 화면을 만든다. 실제로는 PiP 창의 문서, 테스트에서는 jsdom 문서.
// 대화 내용은 언제나 textContent로만 넣는다 (제타 텍스트가 HTML로 해석되지 않게).
import type { Block, Message } from '../../shared/message';
import { ICONS } from './icons';
import { CHANNEL_MAX, avatarLabel, normalizeChannelName } from './names';
import { SLACK_THEME, createAvatarColors } from './theme-slack';

export type ViewState = {
  messages: Message[];
  typing: boolean;
  /** frame이 제타 메시지 목록을 못 찾았다 */
  notFound: boolean;
  /** 지금 대화방. 바뀌면 "처음 본 시각"을 비운다 (칸 번호는 방마다 0부터 다시 시작한다) */
  room?: string | null;
};

/**
 * 화면에 그리는 단위: 같은 사람이 이어서 말한 블록은 하나로 묶는다 (Slack처럼 이름과 아바타를 한 번만).
 * index는 묶음의 첫 메시지 칸 번호 (시각 표시에 쓴다)
 */
type Group =
  | { kind: 'person'; index: number; name: string; role: Message['role']; blocks: Block[] }
  | { kind: 'note'; index: number; blocks: Block[] };

const MY_NAME_FALLBACK = '나';
const CHAR_NAME_FALLBACK = '상대';
/** 맨 아래에서 이 정도 안쪽이면 "맨 아래를 보고 있다"고 보고, 새 메시지가 오면 따라 내려간다 */
const STICK_BOTTOM_PX = 40;

export function groupBlocks(messages: Message[]): Group[] {
  const groups: Group[] = [];
  for (const message of messages) {
    for (const block of message.blocks) {
      const last = groups[groups.length - 1];
      // 캐릭터 쪽의 이름 없는 블록 = 해설(≡). Slack의 인용문처럼 회색 막대로 그린다
      if (message.role === 'char' && block.speaker === null) {
        if (last?.kind === 'note') last.blocks.push(block);
        else groups.push({ kind: 'note', index: message.index, blocks: [block] });
        continue;
      }
      const name = block.speaker ?? (message.role === 'user' ? MY_NAME_FALLBACK : CHAR_NAME_FALLBACK);
      if (last?.kind === 'person' && last.name === name && last.role === message.role) last.blocks.push(block);
      else groups.push({ kind: 'person', index: message.index, name, role: message.role, blocks: [block] });
    }
  }
  return groups;
}

/** "오후 3:42" 모양 */
export function formatTime(date: Date): string {
  return date.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
}

export type PipViewOptions = {
  onSend: (text: string) => void;
  /** 사용자가 헤더의 채널 이름을 바꿨다 (다듬은 이름). 저장은 부른 쪽이 한다 */
  onRename?: (channel: string) => void;
  /** 처음 보일 채널 이름. 없으면 테마 기본값 */
  channel?: string;
  /**
   * 지금 시각. 제타 DOM에는 메시지 시각이 없어서, 메시지를 **처음 본 시각**을 대신 보여 준다.
   * PiP를 열기 전의 메시지는 확장이 그 메시지를 처음 읽은 시각이 된다 (테스트에서는 고정 시각을 넣는다)
   */
  now?: () => Date;
};

export function createPipView(doc: Document, options: PipViewOptions) {
  const { onSend, onRename, now = () => new Date() } = options;
  let channelName = options.channel ?? SLACK_THEME.channel;

  const style = doc.createElement('style');
  style.textContent = SLACK_THEME.css;
  doc.head.append(style);

  // ---- 헤더: ☆ # 채널  ...  👤 N  허들 ⌄  알림  검색  ⋮ / 탭 줄 ----
  const header = el(doc, 'div', 'hd');
  const top = el(doc, 'div', 'hd-top');
  // 채널 이름은 눌러서 바꿀 수 있다 (안에 입력칸이 들어가야 해서 button이 아니라 div)
  const channel = el(doc, 'div', 'ch');
  channel.title = '채널 이름 바꾸기';
  const channelLabel = el(doc, 'span', 'ch-name');
  channel.append(el(doc, 'span', 'hash', '#'), channelLabel);
  const members = icon(doc, 'button', 'pill members', ICONS.person);
  const memberCount = el(doc, 'span', 'count');
  members.append(memberCount);
  const huddle = icon(doc, 'button', 'pill', ICONS.headphones);
  huddle.append('허들');
  huddle.insertAdjacentHTML('beforeend', ICONS.chevron);
  const right = el(doc, 'div', 'hd-right');
  right.append(
    members,
    huddle,
    icon(doc, 'button', 'icon-btn', ICONS.bell),
    icon(doc, 'button', 'icon-btn', ICONS.search),
    icon(doc, 'button', 'icon-btn kebab', ICONS.kebab),
  );
  top.append(icon(doc, 'button', 'icon-btn star', ICONS.star), channel, right);
  const tabs = el(doc, 'div', 'tabs');
  const tab = (svg: string, label: string, className = 'tab') => {
    const node = icon(doc, 'span', className, svg);
    node.append(label);
    return node;
  };
  tabs.append(tab(ICONS.messageFilled, '메시지', 'tab on'), tab(ICONS.canvas, '프로젝트 개요'), icon(doc, 'span', 'tab add', ICONS.plus));
  header.append(top, tabs);

  const banner = el(doc, 'div', 'banner');
  banner.hidden = true;
  // "오늘" 구분선: 목록 밖, 헤더 바로 아래에 고정한다 (목록 안에서 sticky로 두면 스크롤할 때 메시지를 가린다)
  const day = el(doc, 'div', 'day');
  const dayLabel = icon(doc, 'span', '', ICONS.chevron);
  dayLabel.prepend('오늘');
  day.append(dayLabel);
  day.hidden = true;
  const list = el(doc, 'div', 'list');
  const typingLine = el(doc, 'div', 'typing');

  // ---- 입력창: 서식 줄(모양만) / 입력 / 도구 줄(모양만) + 보내기 ----
  const form = el(doc, 'form', '') as HTMLFormElement;
  const fmt = el(doc, 'div', 'fmt');
  const para = el(doc, 'span', 'icon-btn para', '¶');
  para.insertAdjacentHTML('beforeend', ICONS.chevron);
  fmt.append(
    wrapText(doc, 'b', 'B'),
    wrapText(doc, 'i', 'I'),
    wrapText(doc, 'u', 'U'),
    wrapText(doc, 's', 'S'),
    para,
    el(doc, 'span', 'sep'),
    icon(doc, 'span', 'icon-btn', ICONS.link),
    icon(doc, 'span', 'icon-btn', ICONS.olist),
    icon(doc, 'span', 'icon-btn', ICONS.ulist),
    el(doc, 'span', 'sep'),
    icon(doc, 'span', 'icon-btn', ICONS.quote),
    icon(doc, 'span', 'icon-btn', ICONS.code),
    icon(doc, 'span', 'icon-btn', ICONS.codeBlock),
  );
  const input = el(doc, 'textarea', '') as HTMLTextAreaElement;
  input.rows = 1;
  const tools = el(doc, 'div', 'tools');
  const sendButton = icon(doc, 'button', 'send', ICONS.send) as HTMLButtonElement;
  sendButton.type = 'submit';
  sendButton.title = '보내기';
  const sendGroup = el(doc, 'span', 'send-group');
  sendGroup.append(sendButton, el(doc, 'span', 'sep'), icon(doc, 'span', 'send-more', ICONS.chevron));
  tools.append(
    icon(doc, 'span', 'icon-btn plus-circle', ICONS.plus),
    el(doc, 'span', 'icon-btn aa', 'Aa'),
    icon(doc, 'span', 'icon-btn', ICONS.emoji),
    icon(doc, 'span', 'icon-btn', ICONS.at),
    el(doc, 'span', 'sep'),
    icon(doc, 'span', 'icon-btn', ICONS.video),
    icon(doc, 'span', 'icon-btn', ICONS.mic),
    el(doc, 'span', 'sep'),
    icon(doc, 'span', 'icon-btn', ICONS.slash),
    sendGroup,
  );
  form.append(fmt, input, tools);
  doc.body.append(header, banner, day, list, typingLine, form);

  let notFound = false;
  let sendError: string | null = null;
  let lastSent = '';
  /** 실패로 보고 보낸 글을 입력창에 되돌려 놓았다 (늦게 성공이 오면 다시 지운다) */
  let restored = false;
  /** 칸 번호 → 처음 본 시각. 대화방이 바뀌면 비운다 */
  const seenAt = new Map<number, Date>();
  let shownRoom: string | null | undefined;
  /** 이름 → 아바타 색 (창에 등장한 순서대로) */
  const avatarColor = createAvatarColors();

  // ---- 채널 이름: 헤더, 입력창 안내 문구, 창 제목에 같이 쓴다 ----
  function showChannel(): void {
    channelLabel.textContent = channelName;
    input.placeholder = `#${channelName}에 메시지 보내기`;
    doc.title = channelName;
  }
  showChannel();

  /** 채널 이름을 누르면 그 자리에서 입력칸이 된다. Enter나 바깥 클릭으로 저장, Esc로 취소 */
  function startRename(): void {
    if (channel.querySelector('input')) return;
    const field = doc.createElement('input');
    field.className = 'ch-edit';
    field.value = channelName;
    field.maxLength = CHANNEL_MAX;
    let done = false;
    const finish = (save: boolean) => {
      if (done) return;
      done = true;
      const next = save ? normalizeChannelName(field.value) : null;
      if (next && next !== channelName) {
        channelName = next;
        onRename?.(next);
      }
      field.replaceWith(channelLabel);
      showChannel();
    };
    field.addEventListener('keydown', (e) => {
      if (e.isComposing) return; // 한글 조합 중 Enter는 글자 확정
      if (e.key === 'Enter') {
        e.preventDefault();
        finish(true);
      } else if (e.key === 'Escape') {
        finish(false);
      }
    });
    field.addEventListener('blur', () => finish(true));
    channelLabel.replaceWith(field);
    field.focus();
    field.select();
  }
  channel.addEventListener('click', startRename);

  const syncSendButton = () => sendGroup.classList.toggle('ready', input.value.trim() !== '');
  const submit = () => {
    const text = input.value.trim();
    if (!text) return;
    lastSent = text;
    restored = false;
    input.value = '';
    syncSendButton();
    sendError = null;
    renderBanner();
    onSend(text);
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    submit();
  });
  input.addEventListener('input', syncSendButton);
  // Enter로 보내고 Shift+Enter로 줄을 바꾼다. 한글 조합 중(isComposing)의 Enter는 글자 확정이라 보내지 않는다
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      submit();
    }
  });

  function renderBanner() {
    const text = notFound ? '제타 화면 구조를 읽지 못했어요' : sendError;
    banner.hidden = !text;
    banner.textContent = text ?? '';
  }

  function timeOf(index: number): string {
    let at = seenAt.get(index);
    if (!at) seenAt.set(index, (at = now()));
    return formatTime(at);
  }

  function renderGroup(group: Group): HTMLElement {
    if (group.kind === 'note') {
      const note = el(doc, 'div', 'note');
      const quote = el(doc, 'div', 'quote');
      for (const block of group.blocks) for (const s of block.segments) quote.append(el(doc, 'div', 'line', s.text));
      note.append(quote);
      return note;
    }
    const row = el(doc, 'div', `msg ${group.role}`);
    const content = el(doc, 'div', 'content');
    const who = el(doc, 'div', 'who');
    who.append(el(doc, 'span', 'name', group.name), el(doc, 'span', 'time', timeOf(group.index)));
    content.append(who);
    // 대사는 일반 글자, 상황 묘사는 회색 기울임 (FR-6). 원래 순서 그대로
    for (const block of group.blocks) {
      for (const s of block.segments) content.append(el(doc, 'div', s.kind === 'action' ? 'line action' : 'line', s.text));
    }
    row.append(avatar(doc, group.name, avatarColor(group.name)), content);
    return row;
  }

  return {
    update(state: ViewState): void {
      notFound = state.notFound;
      renderBanner();
      if (state.room !== undefined && state.room !== shownRoom) {
        shownRoom = state.room;
        seenAt.clear();
      }

      const groups = groupBlocks(state.messages);
      const names = [...new Set(groups.flatMap((g) => (g.kind === 'person' ? [g.name] : [])))];
      memberCount.textContent = String(names.length);

      const atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < STICK_BOTTOM_PX;
      day.hidden = groups.length === 0;
      list.replaceChildren(...(groups.length ? groups.map(renderGroup) : [el(doc, 'div', 'empty', '아직 메시지가 없어요')]));
      if (atBottom) list.scrollTop = list.scrollHeight;

      const typer = [...groups].reverse().find((g) => g.kind === 'person' && g.role === 'char');
      typingLine.textContent = state.typing ? `${typer?.kind === 'person' ? typer.name : CHAR_NAME_FALLBACK}님이 입력 중입니다…` : '';
    },

    /**
     * 보내기 결과. 실패하면 알리고, 입력창이 비어 있으면 보낸 글을 되돌려 놓는다.
     * 시간 초과로 실패 처리한 뒤에 성공이 늦게 오면, 되돌려 놓은 글을 다시 지운다 (그대로 두면 Enter 한 번에 두 번 보내진다)
     */
    sendResult(ok: boolean): void {
      sendError = ok ? null : '보내지 못했어요. 제타 탭에서 확인해 주세요';
      if (!ok && !input.value) {
        input.value = lastSent;
        restored = true;
        syncSendButton();
      } else if (ok && restored && input.value === lastSent) {
        input.value = '';
        restored = false;
        syncSendButton();
      }
      renderBanner();
    },
  };
}

/** 이름으로 만든 아바타 박스 (성을 뺀 이름 + 그 사람의 색) */
function avatar(doc: Document, name: string, color: string): HTMLElement {
  const box = el(doc, 'span', 'avatar', avatarLabel(name));
  box.style.background = color;
  return box;
}

function el(doc: Document, tag: string, className: string, text?: string): HTMLElement {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** 고정 SVG 아이콘이 든 요소. 대화 텍스트는 여기로 오지 않는다 */
function icon(doc: Document, tag: string, className: string, svg: string): HTMLElement {
  const node = el(doc, tag, className);
  node.innerHTML = svg;
  if (tag === 'button') (node as HTMLButtonElement).type = 'button';
  return node;
}

/** 서식 버튼 모양 (B, I, U, S). 모양만 있고 동작은 없다 */
function wrapText(doc: Document, tag: 'b' | 'i' | 'u' | 's', text: string): HTMLElement {
  const box = el(doc, 'span', 'icon-btn');
  box.append(el(doc, tag, '', text));
  return box;
}
