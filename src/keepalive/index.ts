// 최소화 대응 (단위 06): 제타 탭이 최소화(숨김)돼도 캐릭터 응답이 화면에 그려지게 한다.
// 확장 쪽(isolated world)이 아니라 페이지 자체(MAIN world)에서 실행된다. 페이지의 함수를 바꿔치기해야 해서다.
//
// 왜 필요한가 (docs/zeta-map.md 4절): 탭이 숨겨지면 제타가 응답을 그리지 않아서 PiP에도 오지 않는다.
// 스파이크(spike/extension/keepalive.js)에서 아래 두 조치로 5분 이상 최소화해도 실시간으로 오는 것을 확인했다.
// 페이지 동작을 바꾸는 조치라 제타 업데이트에 따라 깨질 수 있다.

// 1) Page Visibility API를 항상 "보임"으로 고정한다
function fixGetter(proto: object, prop: string, value: unknown): void {
  try {
    Object.defineProperty(proto, prop, { configurable: true, get: () => value });
  } catch {
    // 못 바꾸면 그대로 둔다
  }
}
fixGetter(Document.prototype, 'visibilityState', 'visible');
fixGetter(Document.prototype, 'hidden', false);
fixGetter(Document.prototype, 'webkitVisibilityState', 'visible');
fixGetter(Document.prototype, 'webkitHidden', false);
const swallow = (e: Event) => e.stopImmediatePropagation();
for (const type of ['visibilitychange', 'webkitvisibilitychange', 'freeze']) {
  document.addEventListener(type, swallow, true);
  window.addEventListener(type, swallow, true);
}

// 2) 숨김 상태에서는 requestAnimationFrame이 멈춘다. 100ms 안에 안 불리면 대신 실행한다.
//    대신 실행할 시계로 setTimeout을 쓰면 5분 뒤 크롬의 강한 타이머 억제(연쇄 타이머 1분에 1번)에 걸린다.
//    → 억제를 받지 않는 Web Worker를 시계로 쓴다. Worker를 못 만들면(CSP 등) setTimeout으로 대신한다.
const FALLBACK_MS = 100;
const TICK_MS = 50;
const nativeRAF = window.requestAnimationFrame.bind(window);
const nativeCAF = window.cancelAnimationFrame.bind(window);
const waiting = new Map<number, { cb: FrameRequestCallback; at: number; raf: number }>();
let seq = 0;

function flush(): void {
  const now = performance.now();
  for (const [id, p] of waiting) {
    if (now - p.at < FALLBACK_MS) continue;
    waiting.delete(id);
    nativeCAF(p.raf);
    try {
      p.cb(now);
    } catch (e) {
      // 페이지 코드의 오류는 원래처럼 콘솔에 보이게 하되, 다른 콜백은 계속 실행한다
      setTimeout(() => {
        throw e;
      });
    }
  }
}

let clock = 'worker';
try {
  const url = URL.createObjectURL(new Blob([`setInterval(function(){postMessage(0)},${TICK_MS})`], { type: 'text/javascript' }));
  const worker = new Worker(url);
  worker.onmessage = flush;
  worker.onerror = () => {
    clock = 'timeout';
    mark();
    setInterval(flush, TICK_MS);
  };
} catch {
  clock = 'timeout';
  setInterval(flush, TICK_MS);
}

// 헬스체크용 표식: 어떤 시계로 돌고 있는지 (worker / timeout)
function mark(): void {
  if (document.documentElement) document.documentElement.dataset.z2Clock = clock;
}
if (document.documentElement) mark();
else document.addEventListener('readystatechange', mark, { once: true });

window.requestAnimationFrame = (cb: FrameRequestCallback): number => {
  const id = ++seq;
  const p = { cb, at: performance.now(), raf: 0 };
  p.raf = nativeRAF((t) => {
    if (!waiting.has(id)) return;
    waiting.delete(id);
    cb(t);
  });
  waiting.set(id, p);
  return id;
};
window.cancelAnimationFrame = (id: number): void => {
  const p = waiting.get(id);
  if (!p) return;
  nativeCAF(p.raf);
  waiting.delete(id);
};
