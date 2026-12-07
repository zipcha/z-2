// Document Picture-in-Picture 창 열기 (단위 04, FR-3·8).
// 다른 창 위에 떠 있는 작은 창이다. 사용자가 클릭한 순간에만 열 수 있다 (스파이크로 확인).

type DocumentPictureInPicture = {
  requestWindow(options: { width: number; height: number }): Promise<Window>;
};

/** PiP 창 크기. 업무 메신저의 채널 하나를 띄워 둔 정도 */
const SIZE = { width: 400, height: 600 };

export function pipSupported(): boolean {
  return 'documentPictureInPicture' in window;
}

/**
 * PiP 창을 연다. 열지 못하면 null.
 * 창이 닫히면(사용자가 X를 누르거나 제타 탭이 닫히면) onClose를 부른다.
 * 제타 탭은 PiP 창과 상관없이 그대로다 (FR-8): PiP 창은 화면만 그리고, 제타 쪽 상태는 건드리지 않는다.
 */
export async function openPipWindow(title: string, onClose: () => void): Promise<Window | null> {
  const api = (window as unknown as { documentPictureInPicture?: DocumentPictureInPicture }).documentPictureInPicture;
  if (!api) return null;
  const win = await api.requestWindow(SIZE);
  win.document.title = title;
  win.addEventListener('pagehide', onClose, { once: true });
  return win;
}
