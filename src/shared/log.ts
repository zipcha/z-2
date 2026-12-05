// 확장의 모든 로그는 `[z2]` 접두사를 붙인다. 대화 내용은 절대 로그에 넣지 않는다 (요구사항 6절).

/**
 * 객체는 JSON 글자로 바꿔서 찍는다. 콘솔에서 펼치지 않아도 숫자가 보이고,
 * Claude in Chrome의 콘솔 읽기에도 `Object` 대신 내용이 나온다 (단위 03에서 바꿈).
 */
export function log(where: string, ...details: unknown[]): void {
  console.log('[z2]', where, ...details.map((d) => (typeof d === 'object' && d !== null ? JSON.stringify(d) : d)));
}
