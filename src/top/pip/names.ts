// 아바타 박스에 넣을 짧은 이름 (단위 07).
// 한국어 업무 메신저는 프로필 사진이 없으면 성을 뺀 이름을 넣는다: 한서아 → 서아, 최은관 → 은관.

const HANGUL_ONLY = /^[가-힣]+$/;

/**
 * - 한글 이름 3글자 이상: 성을 빼고 뒤의 두 글자 (한서아 → 서아, 남궁민수 → 민수)
 * - 한글 이름 2글자 이하: 그대로 (서아 → 서아)
 * - 그 밖(영어 등): 첫 글자를 대문자로 (luna → L)
 * 괄호 뒤의 별명("카이 (Kai)")은 빼고 본다.
 */
export function avatarLabel(name: string): string {
  const base = name.replace(/\s*[([].*$/, '').trim() || name.trim();
  if (HANGUL_ONLY.test(base)) return base.length >= 3 ? base.slice(-2) : base;
  const first = [...base][0];
  return first ? first.toUpperCase() : '?';
}
