// Slack풍 테마 (단위 07). 로고와 상호는 쓰지 않고 분위기만 참고한다 (요구사항 4절).
// PiP 창은 빈 문서라서 스타일을 통째로 넣는다.

export const SLACK_THEME = {
  /** 헤더에 보이는 가짜 채널 이름 */
  channel: '프로젝트-논의',
  css: `
* { box-sizing: border-box; }
html, body { height: 100%; }
body {
  margin: 0; display: flex; flex-direction: column;
  font: 15px/1.46668 -apple-system, 'Segoe UI', 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif;
  color: #1d1c1d; background: #fff;
}
.hd {
  display: flex; align-items: center; gap: 6px; flex: none;
  height: 49px; padding: 0 16px; border-bottom: 1px solid #e2e2e2;
  font-weight: 900; font-size: 17px;
}
.hd .hash { color: #616061; font-weight: 400; }
.hd .members { margin-left: auto; font-size: 12px; font-weight: 400; color: #616061;
  border: 1px solid #e2e2e2; border-radius: 6px; padding: 2px 8px; }
.banner { flex: none; padding: 8px 16px; font-size: 13px; background: #fff8e1; color: #6b4e00; border-bottom: 1px solid #f2e2a8; }
.list { flex: 1; overflow-y: auto; padding: 8px 0; }
.empty { color: #616061; font-size: 13px; padding: 24px 16px; text-align: center; }
.msg { display: flex; gap: 8px; padding: 6px 16px; }
.msg:hover { background: #f8f8f8; }
.avatar {
  flex: none; width: 36px; height: 36px; border-radius: 6px;
  display: flex; align-items: center; justify-content: center;
  color: #fff; font-weight: 700; font-size: 15px;
}
.content { min-width: 0; flex: 1; }
.name { font-weight: 900; font-size: 15px; }
.line { white-space: pre-wrap; overflow-wrap: anywhere; }
.action { color: #616061; font-style: italic; }
.note { margin: 2px 16px 2px 60px; padding-left: 10px; border-left: 4px solid #dddddd; color: #616061; font-style: italic; }
.note .line + .line { margin-top: 2px; }
.typing { flex: none; height: 20px; padding: 0 16px; font-size: 12px; color: #616061; }
form { flex: none; margin: 0 16px 16px; border: 1px solid #bbbbbb; border-radius: 8px; display: flex; align-items: flex-end; }
form:focus-within { border-color: #868686; box-shadow: 0 0 0 1px #868686; }
textarea {
  flex: 1; border: 0; outline: 0; resize: none; padding: 10px 12px; max-height: 120px;
  font: inherit; background: transparent; color: inherit;
}
button.send {
  flex: none; margin: 6px; padding: 4px 10px; border: 0; border-radius: 4px;
  background: #007a5a; color: #fff; font-weight: 700; cursor: pointer;
}
button.send:disabled { background: #ddd; color: #888; cursor: default; }
`,
};

/** 이름마다 늘 같은 아바타 색 (업무 메신저처럼 보이게 차분한 색만) */
const AVATAR_COLORS = ['#2eb67d', '#1264a3', '#e8912d', '#9b59b6', '#4a8f9f', '#cd2553', '#5b6a7d'];

export function avatarColor(name: string): string {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.codePointAt(0)!) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}
