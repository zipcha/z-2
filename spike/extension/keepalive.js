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

  // 2) 숨김 상태에서는 requestAnimationFrame이 멈추므로, 100ms 안에 안 불리면 타이머로 대신 실행
  const nativeRAF = window.requestAnimationFrame.bind(window);
  const nativeCAF = window.cancelAnimationFrame.bind(window);
  const pending = new Map();
  let seq = 0;
  window.requestAnimationFrame = (cb) => {
    const id = ++seq;
    let done = false;
    const run = (t) => {
      if (done) return;
      done = true;
      const p = pending.get(id);
      pending.delete(id);
      if (p) { clearTimeout(p.timer); nativeCAF(p.raf); }
      cb(t);
    };
    pending.set(id, { raf: nativeRAF(run), timer: setTimeout(() => run(performance.now()), 100) });
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    const p = pending.get(id);
    if (!p) return;
    nativeCAF(p.raf);
    clearTimeout(p.timer);
    pending.delete(id);
  };
})();
