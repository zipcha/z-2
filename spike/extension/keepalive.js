// 실험: 제타 탭이 최소화(숨김)돼도 응답 렌더링이 계속되게 하기.
// 페이지 자체(MAIN world)에서 실행된다. 확장 스크립트(isolated world)의 값에는 영향 없음.
(() => {
  // 1) Page Visibility API를 항상 "보임"으로
  const fixed = (proto, prop, value) => {
    try { Object.defineProperty(proto, prop, { configurable: true, get: () => value }); } catch (e) { /* 무시 */ }
  };
  fixed(Document.prototype, 'visibilityState', 'visible');
  fixed(Document.prototype, 'hidden', false);
  fixed(Document.prototype, 'webkitVisibilityState', 'visible');
  fixed(Document.prototype, 'webkitHidden', false);
  const swallow = (e) => e.stopImmediatePropagation();
  for (const type of ['visibilitychange', 'webkitvisibilitychange', 'freeze']) {
    document.addEventListener(type, swallow, true);
    window.addEventListener(type, swallow, true);
  }

  // 2) 숨김 상태에서는 requestAnimationFrame이 멈추므로, 100ms 안에 안 불리면 대신 실행한다.
  //    setTimeout으로 대신 돌리면 5분 이상 숨겨진 탭에서 크롬의 강한 타이머 억제(연쇄 타이머 1분 1회)에 걸린다.
  //    → 억제를 받지 않는 Web Worker를 시계로 쓴다. Worker를 못 만들면(CSP 등) setTimeout으로 대체.
  const nativeRAF = window.requestAnimationFrame.bind(window);
  const nativeCAF = window.cancelAnimationFrame.bind(window);
  const FALLBACK_MS = 100;
  const pending = new Map(); // id -> { cb, raf, at }
  let seq = 0;

  const flush = () => {
    const now = performance.now();
    for (const [id, p] of pending) {
      if (now - p.at < FALLBACK_MS) continue;
      pending.delete(id);
      nativeCAF(p.raf);
      try { p.cb(now); } catch (e) { setTimeout(() => { throw e; }); }
    }
  };

  let clock = 'timeout';
  try {
    const src = 'setInterval(function(){postMessage(0)},50)';
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    const worker = new Worker(url);
    worker.onmessage = flush;
    worker.onerror = () => { clock = 'timeout-after-worker-error'; mark(); startTimeoutClock(); };
    clock = 'worker';
  } catch (e) {
    clock = 'timeout(' + e.name + ')';
    startTimeoutClock();
  }
  function startTimeoutClock() { setInterval(flush, 50); }
  function mark() { try { document.documentElement.dataset.z2Clock = clock; } catch (e) { /* 무시 */ } }
  if (document.documentElement) mark(); else document.addEventListener('readystatechange', mark, { once: true });

  window.requestAnimationFrame = (cb) => {
    const id = ++seq;
    const p = { cb, at: performance.now(), raf: 0 };
    p.raf = nativeRAF((t) => {
      if (!pending.has(id)) return;
      pending.delete(id);
      cb(t);
    });
    pending.set(id, p);
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    const p = pending.get(id);
    if (!p) return;
    nativeCAF(p.raf);
    pending.delete(id);
  };
})();
