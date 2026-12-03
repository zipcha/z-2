// zeta-ai.io 최상위 프레임에서 실행. PiP 창 열기와 표시 담당.
// 콘솔 로그에는 대화 내용을 남기지 않고 개수와 길이만 남긴다.
(() => {
  const TAG = '[z2-spike]';
  // content script 콘솔은 외부 도구로 읽기 어려워서, 숨김 DOM에도 남긴다 (개수·길이만, 대화 내용 없음)
  const sink = document.createElement('script');
  sink.type = 'application/json';
  sink.id = 'z2-spike-log';
  document.documentElement.appendChild(sink);
  const entries = [];
  const log = (...a) => {
    console.log(TAG, ...a);
    entries.push({ t: Date.now(), a });
    if (entries.length > 600) entries.shift();
    sink.textContent = JSON.stringify(entries);
  };
  const roomId = () => (location.pathname.match(/^\/[^/]+\/rooms\/([^/]+)/) || [])[1] || null;
  const isRoom = () => !!roomId();

  const messages = new Map(); // data-index -> message (가상 스크롤 대비 누적, 방이 바뀌면 비움)
  let streaming = false;
  let frameError = null;
  let pipWin = null;
  const streamTrace = []; // 스트리밍 중 마지막 캐릭터 메시지의 변화 기록
  let currentRoom = roomId();
  let activeFrameId = null; // 지금 방의 대화 iframe. 이전 iframe에서 늦게 온 스냅샷은 버린다

  function resetRoom(reason) {
    messages.clear();
    streamTrace.length = 0;
    streaming = false;
    frameError = null;
    log('reset', { reason });
    render();
  }

  // ---- 테스트용 떠 있는 버튼 ----
  const btn = document.createElement('button');
  btn.id = 'z2-spike-open';
  btn.textContent = 'PiP 테스트';
  Object.assign(btn.style, { position: 'fixed', right: '12px', bottom: '90px', zIndex: 2147483647, padding: '8px 12px', borderRadius: '8px', border: 'none', background: '#4a154b', color: '#fff', font: '13px sans-serif', cursor: 'pointer' });
  btn.addEventListener('click', openPip);
  const syncBtn = () => {
    btn.style.display = isRoom() ? 'block' : 'none';
    const r = roomId();
    if (r !== currentRoom) { currentRoom = r; activeFrameId = null; resetRoom('room-changed'); }
  };
  document.documentElement.appendChild(btn);
  syncBtn();
  setInterval(syncBtn, 1000);

  // ---- 프레임 메시지 수신 ----
  chrome.runtime.onMessage.addListener((msg) => {
    switch (msg.type) {
      case 'z2:frame:ready':
        if (activeFrameId !== msg.fromFrameId) { activeFrameId = msg.fromFrameId; resetRoom('frame-ready'); }
        log('frame ready', { frameId: msg.fromFrameId, path: msg.path, probe: msg.probe });
        chrome.runtime.sendMessage({ type: 'z2:top:skeleton' });
        break;
      case 'z2:frame:rootswap':
        log('rootswap', { swaps: msg.swaps });
        break;
      case 'z2:frame:diag': {
        const { type, fromFrameId, ...d } = msg;
        log('diag', d);
        break;
      }
      case 'z2:frame:skeleton':
        log('skeleton', { user: msg.user, loading: msg.loading });
        break;
      case 'z2:frame:error':
        frameError = msg.reason;
        log('frame error', msg.reason, msg.probe);
        render();
        break;
      case 'z2:frame:probe':
        log('probe', msg.probe);
        break;
      case 'z2:frame:sent':
        log('sent', msg);
        break;
      case 'z2:frame:snapshot':
        if (activeFrameId !== null && msg.fromFrameId !== activeFrameId) { log('stale snapshot', { from: msg.fromFrameId }); break; }
        try { onSnapshot(msg); } catch (e) { log('top error', `${e.name}: ${e.message} @ ${(e.stack || '').split('\n')[1] || ''}`.slice(0, 300)); }
        break;
      case 'z2:frame:heartbeat': {
        const { type, fromFrameId, ...hb } = msg;
        const s = JSON.stringify(hb);
        if (s !== lastHeartbeat) { log('hb', hb); lastHeartbeat = s; }
        break;
      }
    }
  });

  let lastSummary = '';
  let lastHeartbeat = '';
  // 로딩 표시는 평소에도 떠 있어서 못 쓴다. 생성 중 행(local-reply-)의 글자 수가 최근에 바뀌었는지로 판단.
  const QUIET_MS = 1500;
  let lastGrowAt = 0;
  let quietTimer = null;
  function onSnapshot(msg) {
    // 키가 pending/local → message-로 바뀌므로 data-index 기준으로 누적
    for (const m of msg.messages) messages.set(m.index, m);

    const sorted = ordered();
    const lastChar = [...sorted].reverse().find((m) => m.role === 'char');
    // 마지막 캐릭터 메시지가 바뀔 때마다 기록 (글자 단위인지 문단 단위인지 보기)
    if (lastChar) {
      const cur = { t: msg.at, key: lastChar.key.slice(0, 14), state: lastChar.state, paras: lastChar.paras.length, len: lastChar.paras.reduce((n, p) => n + p.text.length, 0), kinds: lastChar.paras.map((p) => p.kind[0]).join('') };
      const prev = streamTrace[streamTrace.length - 1];
      if (prev && prev.state === 'local' && cur.state === 'local' && cur.len !== prev.len) lastGrowAt = msg.at;
      if (!prev || prev.key !== cur.key || prev.len !== cur.len || prev.paras !== cur.paras) {
        streamTrace.push(cur);
        log('char', cur);
      }
    }
    const wasStreaming = streaming;
    streaming = Date.now() - lastGrowAt < QUIET_MS;
    clearTimeout(quietTimer);
    if (streaming) quietTimer = setTimeout(() => { streaming = false; log('stream done', { traceLen: streamTrace.length }); render(); }, QUIET_MS);
    else if (wasStreaming) log('stream done', { traceLen: streamTrace.length });
    if (streamTrace.length > 300) streamTrace.splice(0, streamTrace.length - 300);

    const summary = JSON.stringify({
      visible: msg.messages.length,
      total: messages.size,
      streaming,
      paused: msg.loadingPaused,
      indexes: msg.messages.map((m) => m.index),
      roles: msg.messages.map((m) => m.role[0]).join(''),
      noBody: msg.messages.filter((m) => !m.found.body).map((m) => m.index),
      kinds: msg.messages.map((m) => m.paras.map((p) => p.kind[0]).join('')),
    });
    if (summary !== lastSummary) { log('snapshot', JSON.parse(summary)); lastSummary = summary; }
    render();
  }

  const ordered = () => [...messages.values()].sort((a, b) => a.index - b.index);

  // ---- PiP ----
  async function openPip() {
    if (!('documentPictureInPicture' in window)) { log('pip unsupported'); return; }
    try {
      pipWin = await documentPictureInPicture.requestWindow({ width: 360, height: 520 });
    } catch (e) {
      log('pip open failed', e.name, e.message);
      return;
    }
    log('pip opened');
    const d = pipWin.document;
    d.head.innerHTML = `<style>
      body{margin:0;font:14px/1.45 -apple-system,'Segoe UI',sans-serif;background:#fff;color:#1d1c1d;display:flex;flex-direction:column;height:100vh}
      #list{flex:1;overflow-y:auto;padding:8px 12px}
      .m{margin:6px 0}.who{font-weight:700;font-size:13px}.user .who{color:#1264a3}
      .action{color:#8a8a8a;font-style:italic}
      .narration{padding-left:8px;border-left:2px solid #e0e0e0}
      .err{background:#fff4e5;color:#8a4b00;padding:8px 12px;font-size:13px}
      .st{font-size:12px;color:#8a8a8a;padding:0 12px 4px}
      .hd{font-weight:700;padding:8px 12px;border-bottom:1px solid #ddd}
      form{display:flex;gap:6px;padding:8px;border-top:1px solid #ddd}
      input{flex:1;padding:6px 8px;border:1px solid #bbb;border-radius:6px}
    </style>`;
    d.body.innerHTML = `<div id="hd" class="hd"></div><div id="err" class="err" hidden></div><div id="list"></div><div id="st" class="st"></div>
      <form id="f"><input id="i" autocomplete="off" placeholder="메시지 보내기"><button>전송</button></form>`;
    d.getElementById('f').addEventListener('submit', (e) => {
      e.preventDefault();
      const i = d.getElementById('i');
      const text = i.value.trim();
      if (!text) return;
      chrome.runtime.sendMessage({ type: 'z2:top:send', text });
      i.value = '';
    });
    pipWin.addEventListener('pagehide', () => { log('pip closed'); pipWin = null; });
    chrome.runtime.sendMessage({ type: 'z2:top:resync' });
    render();
  }

  function render() {
    if (!pipWin) return;
    const d = pipWin.document;
    const err = d.getElementById('err');
    err.hidden = !frameError;
    err.textContent = frameError ? '제타 화면 구조를 읽지 못했어요' : '';
    const list = d.getElementById('list');
    const atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 40;
    // 메시지 하나가 블록 여러 개(해설, 인물별 말풍선)일 수 있어서 블록 단위로 그린다
    const blocks = ordered().flatMap((m) => (m.blocks && m.blocks.length ? m.blocks : [{ speaker: m.speaker, narration: false, paras: m.paras }])
      .map((b) => ({ ...b, role: m.role })));
    list.replaceChildren(...blocks.map((b) => {
      const el = d.createElement('div');
      el.className = 'm ' + b.role + (b.narration ? ' narration' : '');
      if (!b.narration) {
        const who = d.createElement('div');
        who.className = 'who';
        who.textContent = b.speaker || (b.role === 'user' ? '나' : '상대');
        el.appendChild(who);
      }
      for (const p of b.paras) {
        const line = d.createElement('div');
        if (p.kind === 'action' || b.narration) line.className = 'action';
        line.textContent = p.text;
        el.appendChild(line);
      }
      return el;
    }));
    if (atBottom) list.scrollTop = list.scrollHeight;
    d.getElementById('st').textContent = streaming ? '입력 중…' : '';
    // 스파이크 확인용: 지금 어느 방을 보고 있는지 (제품에서는 테마에 맞게 위장)
    d.getElementById('hd').textContent = isRoom() ? document.title.replace(/\s*-\s*제타\s*$/, '') : '대화방이 아니에요';
  }

  // 점검용 명령 통로: 페이지에서 window.dispatchEvent(new CustomEvent('z2-spike-cmd', { detail: 'diag' }))
  const CMDS = new Set(['diag', 'probe', 'resync', 'skeleton']);
  window.addEventListener('z2-spike-cmd', (e) => {
    if (CMDS.has(e.detail)) chrome.runtime.sendMessage({ type: 'z2:top:' + e.detail });
  });

  log('top loaded', { room: isRoom() });
  chrome.runtime.sendMessage({ type: 'z2:top:probe' });
})();
