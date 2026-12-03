import { describe, expect, it } from 'vitest';
import { roomIdFromPath } from './zeta-url';

describe('roomIdFromPath', () => {
  it('대화방 경로에서 roomId를 꺼낸다', () => {
    expect(roomIdFromPath('/ko/rooms/65fa76ef-d4fb-4912-99dc-3ab91fc8b085')).toBe('65fa76ef-d4fb-4912-99dc-3ab91fc8b085');
  });

  it('끝에 슬래시가 있어도 된다', () => {
    expect(roomIdFromPath('/en/rooms/abc/')).toBe('abc');
  });

  it('대화방 목록이나 홈은 대화방이 아니다', () => {
    expect(roomIdFromPath('/ko/rooms')).toBeNull();
    expect(roomIdFromPath('/ko')).toBeNull();
    expect(roomIdFromPath('/')).toBeNull();
  });

  it('방 경로 뒤에 다른 경로가 더 붙으면 null', () => {
    expect(roomIdFromPath('/ko/rooms/abc/messages')).toBeNull();
  });
});
