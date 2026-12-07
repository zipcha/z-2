import { describe, expect, it } from 'vitest';
import { avatarLabel, normalizeChannelName } from './names';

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

describe('normalizeChannelName', () => {
  it('공백은 -로, 영문은 소문자로, 앞의 #은 뺀다', () => {
    expect(normalizeChannelName('  # Design Review 2026 ')).toBe('design-review-2026');
    expect(normalizeChannelName('마케팅 팀')).toBe('마케팅-팀');
  });

  it('비면 null', () => {
    expect(normalizeChannelName('   ')).toBeNull();
    expect(normalizeChannelName('#')).toBeNull();
  });

  it('80자까지만', () => {
    expect(normalizeChannelName('a'.repeat(100))).toHaveLength(80);
  });
});
