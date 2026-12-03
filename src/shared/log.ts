// 확장의 모든 로그는 `[z2]` 접두사를 붙인다. 대화 내용은 절대 로그에 넣지 않는다 (요구사항 6절).

export function log(where: string, ...details: unknown[]): void {
  console.log('[z2]', where, ...details);
}
