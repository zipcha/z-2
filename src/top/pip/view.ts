// PiP 창의 화면 (단위 04 FR-4·5·6, 05 FR-7, 07 테마).
// 문서(document)를 받아서 그 안에 화면을 만든다. 실제로는 PiP 창의 문서, 테스트에서는 jsdom 문서.
// 대화 내용은 언제나 textContent로만 넣는다 (제타 텍스트가 HTML로 해석되지 않게).
import type { Block, Message } from '../../shared/message';
import { SLACK_THEME, avatarColor } from './theme-slack';

export type ViewState = {
  messages: Message[];
  typing: boolean;
  /** frame이 제타 메시지 목록을 못 찾았다 */
  notFound: boolean;
};

/** 화면에 그리는 단위: 같은 사람이 이어서 말한 블록은 하나로 묶는다 (Slack처럼 이름과 아바타를 한 번만) */
type Group =
  | { kind: 'person'; name: string; role: Message['role']; blocks: Block[] }
  | { kind: 'note'; blocks: Block[] };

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
        else groups.push({ kind: 'note', blocks: [block] });
        continue;
      }
      const name = block.speaker ?? (message.role === 'user' ? MY_NAME_FALLBACK : CHAR_NAME_FALLBACK);
      if (last?.kind === 'person' && last.name === name && last.role === message.role) last.blocks.push(block);
      else groups.push({ kind: 'person', name, role: message.role, blocks: [block] });
    }
  }
  return groups;
}

export function createPipView(doc: Document, onSend: (text: string) => void) {
  const style = doc.createElement('style');
  style.textContent = SLACK_THEME.css;
  doc.head.append(style);

  const header = el(doc, 'div', 'hd');
  header.append(el(doc, 'span', 'hash', '#'), el(doc, 'span', '', SLACK_THEME.channel));
  const members = el(doc, 'span', 'members');
  header.append(members);
  const banner = el(doc, 'div', 'banner');
  banner.hidden = true;
  const list = el(doc, 'div', 'list');
  const typingLine = el(doc, 'div', 'typing');

  const form = el(doc, 'form', '') as HTMLFormElement;
  const input = el(doc, 'textarea', '') as HTMLTextAreaElement;
  input.rows = 1;
  input.placeholder = `#${SLACK_THEME.channel}에 메시지 보내기`;
  const sendButton = el(doc, 'button', 'send', '보내기') as HTMLButtonElement;
  sendButton.type = 'submit';
  form.append(input, sendButton);
  doc.body.append(header, banner, list, typingLine, form);

  let notFound = false;
  let sendError: string | null = null;
  let lastSent = '';

  const submit = () => {
    const text = input.value.trim();
    if (!text) return;
    lastSent = text;
    input.value = '';
    sendError = null;
    renderBanner();
    onSend(text);
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    submit();
  });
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

  return {
    update(state: ViewState): void {
      notFound = state.notFound;
      renderBanner();

      const groups = groupBlocks(state.messages);
      const names = new Set(groups.flatMap((g) => (g.kind === 'person' ? [g.name] : [])));
      members.textContent = `멤버 ${names.size}`;

      const atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < STICK_BOTTOM_PX;
      list.replaceChildren(
        ...(groups.length ? groups.map((g) => renderGroup(doc, g)) : [el(doc, 'div', 'empty', '아직 메시지가 없어요')]),
      );
      if (atBottom) list.scrollTop = list.scrollHeight;

      const typer = [...groups].reverse().find((g) => g.kind === 'person' && g.role === 'char');
      typingLine.textContent = state.typing ? `${typer?.kind === 'person' ? typer.name : CHAR_NAME_FALLBACK}님이 입력 중입니다…` : '';
    },

    /** 보내기 결과. 실패하면 알리고, 입력창이 비어 있으면 보낸 글을 되돌려 놓는다 */
    sendResult(ok: boolean): void {
      sendError = ok ? null : '보내지 못했어요. 제타 탭에서 확인해 주세요';
      if (!ok && !input.value) input.value = lastSent;
      renderBanner();
    },
  };
}

function renderGroup(doc: Document, group: Group): HTMLElement {
  if (group.kind === 'note') {
    const note = el(doc, 'div', 'note');
    for (const block of group.blocks) for (const s of block.segments) note.append(el(doc, 'div', 'line', s.text));
    return note;
  }
  const row = el(doc, 'div', `msg ${group.role}`);
  const avatar = el(doc, 'div', 'avatar', [...group.name][0] ?? '?');
  avatar.style.background = avatarColor(group.name);
  const content = el(doc, 'div', 'content');
  content.append(el(doc, 'div', 'name', group.name));
  // 대사는 일반 글자, 상황 묘사는 회색 기울임 (FR-6). 원래 순서 그대로
  for (const block of group.blocks) {
    for (const s of block.segments) content.append(el(doc, 'div', s.kind === 'action' ? 'line action' : 'line', s.text));
  }
  row.append(avatar, content);
  return row;
}

function el(doc: Document, tag: string, className: string, text?: string): HTMLElement {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
