// frame.pingpong.ai iframe 안에서 실행. 제타 DOM 읽기와 입력/전송 담당.
(() => {
  // warm.html 같은 보조 iframe은 무시
  if (/warm\.html$/.test(location.pathname)) return;

  const S = {
    log: '[role="log"]',
    // 확정 메시지 message-…, 전송 직후 내 메시지 pending-user-…, 생성 중/직후 응답 local-reply-…
    row: '[data-key]:not([data-key="first-guide"])',
    userBubble: '.bg-bubble-user',
    activeSlide: '.swiper-slide-active',
    body: '.chat',
    speaker: 'span.caption1',
    loading: '[data-testid="message-loading"]',
    textarea: 'textarea[name="message"]',
    send: '[data-testid="chat-send-button"]',
  };

  const send = (type, data) => chrome.runtime.sendMessage({ type: 'z2:frame:' + type, ...data }).catch(() => {});

  // 문단을 상황 묘사(em)와 대사로 나눠 원래 순서대로 반환
  // 한 응답 안에 .chat이 여러 개(덩어리) 생기므로 전부 순서대로 읽는다.
  // 생성 중인 마지막 덩어리는 <p>/<em> 없이 원문이라 *...*를 직접 나눈다.
  function parseBodies(bodies) {
    const out = [];
    const push = (kind, text, group) => {
      text = text.trim();
      if (!text) return;
      const last = out[out.length - 1];
      if (last && last.kind === kind && last.group === group) last.text += ' ' + text;
      else out.push({ kind, text, group });
    };
    for (const body of bodies) {
      const ps = body.querySelectorAll('p');
      for (const p of (ps.length ? ps : [body])) {
        for (const node of p.childNodes) {
          if (node.nodeType === 1 && node.tagName === 'EM') { push('action', node.textContent, p); continue; }
          // 원문 텍스트의 *...* (닫히지 않은 * 뒤는 생성 중인 상황 묘사로 본다)
          const parts = (node.textContent || '').split('*');
          parts.forEach((part, i) => push(i % 2 ? 'action' : 'speech', part, p));
        }
      }
    }
    return out.map(({ kind, text }) => ({ kind, text }));
  }

  function readRow(row) {
    const isUser = !!row.querySelector(S.userBubble);
    const scope = isUser ? row.querySelector(S.userBubble) : (row.querySelector(S.activeSlide) || row);
    let bodies = scope ? (scope.matches(S.body) ? [scope] : [...scope.querySelectorAll(S.body)]) : [];
    if (!bodies.length && isUser && scope) bodies = [scope]; // 내 말풍선에 .chat이 없으면 말풍선 자체를 본문으로
    // 한 행에 해설과 여러 인물의 말풍선이 섞일 수 있어서 .chat 하나를 블록 하나로 본다.
    // 이름이 붙은 블록 = 인물 대사, 이름이 없는 캐릭터 쪽 블록 = 해설(≡)
    const blocks = bodies.map((b) => {
      const speaker = speakerOf(b, row);
      return { speaker, narration: !isUser && !speaker, paras: parseBodies([b]) };
    });
    // 같은 화자의 연속 블록(생성 중 덩어리)은 하나로 합친다
    const merged = [];
    for (const b of blocks) {
      const last = merged[merged.length - 1];
      if (last && last.speaker === b.speaker && last.narration === b.narration) last.paras.push(...b.paras);
      else merged.push(b);
    }
    const key = row.dataset.key;
    return {
      key,
      state: key.startsWith('message-') ? 'final' : key.startsWith('pending-user-') ? 'pending' : key.startsWith('local-reply-') ? 'local' : 'other',
      index: Number(row.dataset.index),
      role: isUser ? 'user' : 'char',
      speaker: (merged.find((b) => b.speaker) || {}).speaker || '',
      found: { body: bodies.length, activeSlide: !!row.querySelector(S.activeSlide) },
      blocks: merged,
      paras: merged.flatMap((b) => b.paras),
    };
  }

  // .chat에서 위로 최대 3단계 올라가며 찾는 화자 이름 (2026-12-03 기준: 말풍선은 3단계 위에 이름이 있고,
  // 해설 블록은 3단계 안에 이름이 없음). 여러 화자를 감싸는 높이에 닿으면 이름 없음(해설)
  const SPEAKER_MAX_UP = 3;
  function speakerOf(body, row) {
    let el = body;
    for (let up = 0; up < SPEAKER_MAX_UP && el && el !== row; up++) {
      el = el.parentElement;
      if (!el) break;
      const caps = el.querySelectorAll(S.speaker);
      if (caps.length === 1) return caps[0].textContent.trim();
      if (caps.length > 1) return null;
    }
    return null;
  }

  // 텍스트 없이 태그/클래스/data 속성만 남긴 구조 (디버그용)
  function skeleton(el, depth = 0) {
    if (!el || depth > 12) return null;
    const attrs = [...el.attributes].filter((a) => a.name.startsWith('data-') || a.name === 'role').map((a) => `${a.name}=${a.value.slice(0, 24)}`);
    return {
      t: el.tagName.toLowerCase() + (el.classList.length ? '.' + [...el.classList].filter((c) => !/[:[/]/.test(c)).slice(0, 6).join('.') : ''),
      a: attrs.length ? attrs : undefined,
      txt: [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) ? true : undefined,
      c: el.children.length ? [...el.children].map((c) => skeleton(c, depth + 1)) : undefined,
    };
  }

  // 구조 진단: 대화 내용 없이 키 이름(숫자는 #), 개수, 길이만
  function diag() {
    const mask = (s) => (s || '').replace(/\d{3,}/g, '#').replace(/[A-Za-z0-9]{6,}$/, '~');
    const all = [...document.querySelectorAll('*')];
    return {
      dataKeys: [...document.querySelectorAll('[data-key]')].map((e) => ({ key: mask(e.dataset.key), idx: e.dataset.index, inLog: !!e.closest(S.log) })),
      chats: [...document.querySelectorAll(S.body)].map((c) => {
        const row = c.closest('[data-key]');
        return { rowKey: row ? mask(row.dataset.key) : null, inLog: !!c.closest(S.log), ps: c.querySelectorAll('p').length, len: c.textContent.length, slide: !!c.closest('.swiper-slide'), activeSlide: !!c.closest(S.activeSlide) };
      }),
      // 행별 블록: 각 .chat에서 위로 올라가며 처음 만나는 화자 이름(span.caption1)과의 관계
      rows: [...document.querySelectorAll(S.row)].map((row) => ({
        key: mask(row.dataset.key),
        idx: row.dataset.index,
        user: !!row.querySelector(S.userBubble),
        blocks: [...row.querySelectorAll(S.body)].map((c) => {
          let el = c, depth = 0, speaker = null;
          while (el && el !== row && !speaker) {
            el = el.parentElement; depth++;
            const caps = el ? el.querySelectorAll(S.speaker) : [];
            if (caps.length === 1) speaker = caps[0].textContent.trim();
            else if (caps.length > 1) break; // 여러 화자를 감싸는 높이까지 올라오면 중단
          }
          return { speaker, depth, ps: c.querySelectorAll('p').length, len: c.textContent.length, cls: [...c.classList].filter((k) => !/[:[/]/.test(k)).slice(0, 8).join('.') };
        }),
      })),
      rowSkel: (() => {
        const rows = [...document.querySelectorAll(S.row)];
        const pick = rows.find((r) => !r.querySelector(S.userBubble) && !r.querySelector(S.speaker)) || rows[0];
        const multi = rows.find((r) => r.querySelectorAll(S.body).length > 1);
        return { noSpeaker: skeleton(pick), multi: skeleton(multi) };
      })(),
      logs: document.querySelectorAll(S.log).length,
      loading: skeleton(document.querySelector(S.loading)),
      shadowHosts: all.filter((e) => e.shadowRoot).length,
      innerFrames: document.querySelectorAll('iframe').length,
    };
  }

  function probe() {
    return Object.fromEntries(Object.entries(S).map(([k, sel]) => [k, document.querySelectorAll(sel).length]));
  }

  let root = null;
  let rootSwaps = 0;
  let pending = false;
  function snapshot() {
    pending = false;
    const cur = document.querySelector(S.log);
    if (!cur) return send('error', { reason: 'log-lost', probe: probe() });
    if (cur !== root) {
      if (root) { rootSwaps++; send('rootswap', { swaps: rootSwaps }); }
      root = cur;
    }
    const rows = [...root.querySelectorAll(S.row)];
    const loadingEl = document.querySelector(S.loading);
    send('snapshot', {
      messages: rows.map(readRow),
      streaming: !!loadingEl,
      loadingPaused: loadingEl ? loadingEl.getAttribute('data-paused') : null,
      at: Date.now(),
    });
  }
  // 계측: 감시 콜백/스냅샷 횟수와 예외를 2초마다 보고
  const stat = { mut: 0, snaps: 0, errs: 0, lastErr: null };
  function safeSnapshot() {
    stat.snaps++;
    try { snapshot(); } catch (e) {
      pending = false;
      stat.errs++;
      stat.lastErr = `${e.name}: ${e.message} @ ${(e.stack || '').split('\n')[1] || ''}`.slice(0, 300);
    }
  }
  setInterval(() => {
    try {
      send('heartbeat', { ...stat, hasLog: !!document.querySelector(S.log), rows: document.querySelectorAll(S.row).length, loading: !!document.querySelector(S.loading), vis: document.visibilityState, clock: document.documentElement.dataset.z2Clock || 'none' });
    } catch (e) { /* 확장 컨텍스트가 끊긴 경우 */ }
  }, 2000);
  const schedule = () => { stat.mut++; if (!pending) { pending = true; setTimeout(safeSnapshot, 50); } };

  function attach() {
    root = document.querySelector(S.log);
    if (!root) return false;
    // log 요소가 교체될 수 있어서 body 전체를 감시하고, 스냅샷마다 log를 다시 찾는다
    new MutationObserver(schedule).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'data-key', 'data-index', 'data-paused'] });
    send('ready', { origin: location.origin, path: location.pathname, probe: probe() });
    safeSnapshot();
    return true;
  }

  // 화면 구조를 못 읽으면 조용히 실패하지 않고 알린다
  let tries = 0;
  (function waitForLog() {
    if (attach()) return;
    if (++tries > 40) { send('error', { reason: 'log-not-found', probe: probe() }); return; }
    setTimeout(waitForLog, 250);
  })();

  // top.js에서 온 요청 처리
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === 'z2:top:probe') send('probe', { probe: probe() });
    if (msg.type === 'z2:top:skeleton' && root) {
      const userRow = [...root.querySelectorAll(S.row)].find((r) => r.querySelector(S.userBubble));
      send('skeleton', { user: skeleton(userRow), loading: skeleton(document.querySelector(S.loading)) });
    }
    if (msg.type === 'z2:top:resync' && root) safeSnapshot();
    if (msg.type === 'z2:top:diag') send('diag', diag());
    if (msg.type === 'z2:top:send') sendText(msg.text);
  });

  function sendText(text) {
    const ta = document.querySelector(S.textarea);
    if (!ta) return send('sent', { ok: false, reason: 'textarea-not-found' });
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    ta.focus();
    setter.call(ta, text);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    setTimeout(() => {
      const btn = document.querySelector(S.send);
      const state = { valueAfterInput: ta.value === text, btnFound: !!btn, btnDisabled: btn ? (btn.disabled || btn.getAttribute('aria-disabled') === 'true') : null };
      if (!btn || state.btnDisabled) return send('sent', { ok: false, reason: 'send-button-unavailable', ...state });
      btn.click();
      setTimeout(() => send('sent', { ok: true, ...state, cleared: ta.value === '' }), 300);
    }, 100);
  }
})();
