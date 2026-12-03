// 프레임 사이 메시지 중계.
// frame.js(iframe) -> 최상위 frameId 0 의 top.js
// top.js -> 같은 탭의 모든 프레임 (frame.js가 자기 메시지만 처리)
chrome.runtime.onMessage.addListener((msg, sender) => {
  const tabId = sender.tab && sender.tab.id;
  if (tabId == null || !msg || typeof msg.type !== 'string') return;

  if (msg.type.startsWith('z2:frame:')) {
    chrome.tabs.sendMessage(tabId, { ...msg, fromFrameId: sender.frameId }, { frameId: 0 })
      .catch(() => {});
  } else if (msg.type.startsWith('z2:top:')) {
    chrome.tabs.sendMessage(tabId, msg).catch(() => {});
  }
});
