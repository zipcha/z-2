import { describe, expect, it } from 'vitest';
import { avatarLabel } from './names';

describe('avatarLabel', () => {
  it('한글 세 글자 이름은 성을 뺀다', () => {
    expect(avatarLabel('한서아')).toBe('서아');
    expect(avatarLabel('최은관')).toBe('은관');
  });

  it('두 글자 성(네 글자 이름)도 뒤의 두 글자', () => {
    expect(avatarLabel('남궁민수')).toBe('민수');
  });

  it('두 글자 이하 한글 이름은 그대로', () => {
    expect(avatarLabel('서아')).toBe('서아');
    expect(avatarLabel('나')).toBe('나');
  });

  it('영어 등은 첫 글자를 대문자로', () => {
    expect(avatarLabel('luna')).toBe('L');
    expect(avatarLabel('Kai Park')).toBe('K');
  });

  it('괄호 뒤 별명은 빼고 본다', () => {
    expect(avatarLabel('한서아 (Seoa)')).toBe('서아');
  });

  it('빈 이름은 ?', () => {
    expect(avatarLabel('')).toBe('?');
  });
});
