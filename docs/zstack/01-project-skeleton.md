# 01. 프로젝트 뼈대

## 1. 명세

이번 단위의 목표: **기능은 없지만, 빌드 → 테스트 → 크롬 로드가 한 번에 되는 빈 확장**.
이후 모든 단위가 이 위에서 "테스트로 검증하고, 실제 크롬에서 확인"할 수 있게 하는 기반이다.

### 수용 기준

| ID | 기준 | 확인 방법 |
|---|---|---|
| S1-1 | `npm run build`를 실행하면 `dist/`에 크롬에 그대로 로드할 수 있는 확장(manifest + 스크립트)이 만들어진다 | 명령 실행, `dist/` 내용 확인 |
| S1-2 | `npm test`를 실행하면 Vitest(jsdom)로 TypeScript 테스트가 돌고, 예시 테스트 1개가 통과한다 | 명령 실행 결과 |
| S1-3 | `dist/`를 크롬에 로드하고 제타 대화방을 열면, 최상위 프레임과 대화 iframe 양쪽에서 확장 스크립트가 실행된 흔적이 보인다 (콘솔 `[z2]` 로그) | 실제 크롬 (zstack 헬스체크의 첫 형태) |
| S1-4 | `npm run typecheck`가 타입 오류 없이 통과한다 | 명령 실행 결과 |

### 정한 것

- 언어 TypeScript, 번들러 esbuild(빌드 스크립트 하나), 테스트 Vitest + jsdom
- 소스는 `src/`, 결과물은 `dist/` (git에 올리지 않음)
- 확장 이름은 일단 "z-2 (dev)". 위장용 이름과 아이콘은 테마 단위에서 정한다
- 권한: 호스트 권한 `zeta-ai.io`, `frame.pingpong.ai` 두 곳만 (요구사항 6절)

### 범위 밖

- 제타 DOM 읽기, PiP, 메시지 전송 등 기능 일체 (단위 02부터)
- 스파이크의 `keepalive.js` (단위 06)
- 린터/포매터 설정 (필요해지면 그때)
- 개발 중 자동 재빌드(watch) — 있으면 편하지만 이해할 것이 늘어나서 미룸

## 2. 구현
- 커밋: `c54e60b` docs: zstack 검증 프로세스 정의 / `4d3c1f8` build: 프로젝트 뼈대 (TypeScript + esbuild + Vitest)
- 파일: `build.mjs`, `src/manifest.json`, `src/top/index.ts`, `src/frame/index.ts`, `src/shared/log.ts`, `src/shared/zeta-url.ts`(+ 테스트), `tsconfig.json`, `vitest.config.ts`

## 3. 자동 검증
- 빌드: `npm run build` → `dist/top.js`, `dist/frame.js`, `dist/manifest.json`
- 테스트: `npm test` → Test Files 1 passed, Tests 3 passed (`roomIdFromPath`)
- 타입: `npm run typecheck` → 오류 없음
- 헬스체크: 실제 크롬에 `dist/` 로드 후 제타 대화방 새로고침 → 콘솔에 `[z2] top`과 `[z2] frame` 두 줄 (은관님 확인). 최상위 프레임에는 `html[data-z2="top"]` 표식도 남긴다

## 4. 근거와 결정
| 수용 기준 | 근거 |
|---|---|
| S1-1 | `npm run build` 출력, `dist/` 파일 3개 |
| S1-2 | `npm test` 3개 통과 |
| S1-3 | 은관님 크롬 콘솔에서 top·frame 로그 둘 다 확인 |
| S1-4 | `npm run typecheck` 종료 코드 0 |

- 결정:
  - **esbuild 직접 호출 (Vite 아님)**: 진입점 2개를 파일 2개로 묶기만 하면 된다. 빌드 스크립트 20줄로 전부 읽을 수 있는 쪽을 택했다
  - **`format: 'iife'`**: content script는 ES module `import`를 쓸 수 없고, 같은 페이지의 다른 스크립트와 전역 변수가 섞이지 않아야 한다
  - **`sourcemap: 'inline'`**: 개발 중 DevTools에서 원래 `.ts`로 디버깅. 배포용 빌드에서는 빼야 한다 (나중 단위)
  - **watch 없음**: 매번 `npm run build` 후 확장 새로고침. 편의보다 이해할 것을 줄이는 쪽
  - **background 없음**: 이번 단위엔 프레임 간 메시지가 없다. 단위 03에서 추가

## 5. 이해 확인
### 질문과 내 답

### 직접 수정
- 과제:
- 내가 한 변경:
- 막힌 곳과 배운 것:
