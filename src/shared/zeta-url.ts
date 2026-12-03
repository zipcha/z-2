// 제타 URL 판별. 대화방 URL은 `/{locale}/rooms/{roomId}` 형태다 (docs/zeta-map.md 3절 #1).

const ROOM_PATH = /^\/[^/]+\/rooms\/([^/]+)\/?$/;

/** 대화방 경로면 roomId를, 아니면 null을 돌려준다. */
export function roomIdFromPath(pathname: string): string | null {
  const match = ROOM_PATH.exec(pathname);
  return match ? match[1] : null;
}
