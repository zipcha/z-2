// 사용자 설정 저장 (단위 07). 요구사항 6절: 저장하는 건 설정뿐이고, 대화 내용은 저장하지 않는다.
// chrome.storage.local은 이 확장만 읽을 수 있는 저장소다 (제타 페이지는 못 읽는다).

const CHANNEL_KEY = 'channel';

/** 사용자가 바꾼 채널 이름. 없거나 못 읽으면 undefined (테마 기본값을 쓴다) */
export async function loadChannel(): Promise<string | undefined> {
  try {
    const saved = await chrome.storage.local.get(CHANNEL_KEY);
    const value = saved[CHANNEL_KEY];
    return typeof value === 'string' ? value : undefined;
  } catch {
    return undefined;
  }
}

export function saveChannel(channel: string): void {
  try {
    chrome.storage.local.set({ [CHANNEL_KEY]: channel }).catch(() => {});
  } catch {
    // 확장을 새로고침해서 이 스크립트가 끊긴 경우. 이번 창에서는 바뀐 이름이 그대로 보인다
  }
}
