// Slack풍 테마 (단위 07). 로고와 상호는 쓰지 않고 분위기만 참고한다 (요구사항 4절).
// Slack 데스크톱 앱에서 채널 하나를 "새 창에서 열기"로 띄운 모습을 흉내 낸다.
// PiP 창은 빈 문서라서 스타일을 통째로 넣는다.

export const SLACK_THEME = {
  /** 헤더에 보이는 가짜 채널 이름 */
  channel: '프로젝트-논의',
  css: `
* { box-sizing: border-box; }
html, body { height: 100%; }
body {
  margin: 0; display: flex; flex-direction: column;
  font: 15px/1.46668 Lato, -apple-system, 'Segoe UI', 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif;
  color: #1d1c1d; background: #fff;
  -webkit-font-smoothing: antialiased;
}
button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
svg { display: block; }

/* ---- 헤더: 채널 이름 줄 + 탭 줄 ---- */
.hd { flex: none; border-bottom: 1px solid #e8e8e8; }
.hd-top { display: flex; align-items: center; gap: 2px; height: 44px; padding: 0 8px 0 10px; }
.ch { display: flex; align-items: center; gap: 4px; min-width: 0; padding: 2px 6px; border-radius: 6px; font-weight: 900; font-size: 17px; }
.ch:hover { background: #f4f4f4; }
.ch { cursor: pointer; }
.ch-name { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ch-edit { min-width: 0; width: 180px; font: inherit; color: inherit; border: 1px solid #1264a3; border-radius: 4px; padding: 0 4px; outline: 0; box-shadow: 0 0 0 1px #1264a3; }
.ch .hash { font-weight: 900; }
.hd-right { margin-left: auto; display: flex; align-items: center; gap: 2px; flex: none; }
.pill { display: flex; align-items: center; gap: 3px; height: 28px; padding: 0 6px; border-radius: 6px; font-size: 13px; color: #1d1c1d; }
.pill:hover, .icon-btn:hover { background: #f4f4f4; }
.icon-btn { display: flex; align-items: center; justify-content: center; flex: none; width: 28px; height: 28px; border-radius: 6px; color: #1d1c1d; }
.hd-top .icon-btn.star { color: #1d1c1d; }
.hd-top .kebab { width: 20px; }
.tabs { display: flex; gap: 4px; padding: 0 10px; height: 34px; align-items: stretch; font-size: 13px; overflow: hidden; white-space: nowrap; }
.tab { display: flex; align-items: center; gap: 5px; padding: 0 6px; color: #1d1c1d; border-bottom: 2px solid transparent; }
.tab.on { font-weight: 700; border-bottom-color: #611f69; }
.tab.add { padding: 0 4px; }

.banner { flex: none; padding: 8px 16px; font-size: 13px; background: #fff8e1; color: #6b4e00; border-bottom: 1px solid #f2e2a8; }

/* ---- 메시지 목록 ---- */
.list { flex: 1; overflow-y: auto; padding: 0 0 8px; }
.empty { color: #616061; font-size: 13px; padding: 24px 16px; text-align: center; }
.day { position: relative; flex: none; display: flex; justify-content: center; padding: 8px 0; }
.day[hidden] { display: none; }
.day::before { content: ''; position: absolute; left: 0; right: 0; top: 50%; border-top: 1px solid #e8e8e8; }
.day span { position: relative; display: flex; align-items: center; gap: 2px; padding: 2px 8px 2px 14px; border: 1px solid #e8e8e8; border-radius: 24px; background: #fff; font-size: 13px; font-weight: 700; }
.msg { display: flex; gap: 8px; padding: 8px 20px 8px 16px; }
.msg:hover, .note:hover { background: #f8f8f8; }
.avatar {
  flex: none; width: 36px; height: 36px; border-radius: 8px;
  display: flex; align-items: center; justify-content: center;
  color: #fff; font-weight: 700; font-size: 13px; letter-spacing: -0.5px; line-height: 1;
}
.content { min-width: 0; flex: 1; }
.who { display: flex; align-items: baseline; gap: 8px; }
.name { font-weight: 900; font-size: 15px; }
.time { font-size: 12px; color: #616061; }
.line { white-space: pre-wrap; overflow-wrap: anywhere; }
.action { color: #616061; font-style: italic; }
.note { padding: 2px 20px 6px 60px; }
.note .quote { padding-left: 12px; border-left: 4px solid #dddddd; color: #616061; font-style: italic; }
.typing { flex: none; height: 20px; padding: 0 20px; font-size: 12px; color: #616061; }

/* ---- 입력창: 서식 줄 + 입력 + 도구 줄 ---- */
form { flex: none; margin: 0 12px 12px; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden; }
form:focus-within { border-color: #c8c8c8; }
.fmt, .tools { display: flex; align-items: center; gap: 1px; padding: 3px 4px; overflow: hidden; }
.fmt { background: #f8f8f8; color: #b0b0b0; }
.tools { color: #5e5d60; }
.fmt .icon-btn, .tools .icon-btn { width: 26px; height: 26px; color: inherit; }
.fmt b, .fmt i, .fmt u, .fmt s { font-size: 15px; font-family: Georgia, serif; }
.fmt .para { width: 34px; gap: 1px; font-size: 15px; }
.sep { flex: none; width: 1px; height: 18px; background: #dddddd; margin: 0 4px; }
textarea {
  display: block; width: 100%; border: 0; outline: 0; resize: none; padding: 8px 10px; max-height: 120px;
  font: inherit; background: transparent; color: inherit;
}
textarea::placeholder { color: #8d8d8d; }
.tools .plus-circle { border-radius: 50%; background: #f0f0f0; }
.tools .aa { font-size: 15px; text-decoration: underline; text-underline-offset: 2px; }
.send-group { margin-left: auto; display: flex; align-items: center; height: 28px; border-radius: 4px; color: #b0b0b0; flex: none; }
.send-group.ready { background: #007a5a; color: #fff; }
.send-group .sep { height: 16px; margin: 0; background: currentColor; opacity: .3; }
button.send { display: flex; align-items: center; justify-content: center; width: 30px; height: 28px; color: inherit; }
.send-more { display: flex; align-items: center; justify-content: center; width: 20px; height: 28px; }
`,
};

/** Slack 기본 아바타처럼 진하고 차분한 색만 */
export const AVATAR_COLORS = ['#2eb67d', '#1264a3', '#e8912d', '#9b59b6', '#4a8f9f', '#cd2553', '#5b6a7d', '#36c5f0'];

/**
 * 창에 처음 등장한 순서대로 색을 준다. 한 번 받은 색은 그 창이 닫힐 때까지 바뀌지 않는다.
 * 이름 해시로 고르면 대화 상대 두 명이 같은 색에 걸리는 일이 잦아서(31 ≡ -1 mod 8), 한 창 안에서 8명까지는 겹치지 않게 했다.
 */
export function createAvatarColors(): (name: string) => string {
  const assigned = new Map<string, string>();
  return (name) => {
    let color = assigned.get(name);
    if (!color) assigned.set(name, (color = AVATAR_COLORS[assigned.size % AVATAR_COLORS.length]));
    return color;
  };
}
