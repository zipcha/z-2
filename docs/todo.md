# TODO

> 목표: **월요일(12/7)까지 지원** (12/5에 일정 변경).
> 단위가 끝날 때마다 체크하고 push한다.

## 일정

| 날 | 작업 |
|---|---|
| 목 12/3 밤 | 집 컴퓨터 준비 + 02 파서 ✅ |
| 금 12/4 | 02 이해 확인 ✅ (03~05는 밀림) |
| 토 12/5 | 03 실시간 반영, 04 PiP 열고 닫기 |
| 일 12/6 | 05 보내기, 06 최소화 대응, 07 Slack 테마 |
| 월 12/7 | 설명서·시연 GIF → **지원**. 시간이 남으면 08~10 |

## 새 컴퓨터 준비

- [ ] Node.js, Git, VS Code, Claude Code 설치
- [ ] git 작성자 설정 (`user.name`, `user.email`)
- [ ] `git clone https://github.com/zipcha/z-2.git` → `npm install` → `npm test` (4개 통과)
- [ ] 크롬: Claude in Chrome 연결, 제타 로그인(제타패스 계정)
- [ ] `npm run build` → 크롬에 `dist/`를 압축해제된 확장으로 로드 → 콘솔에 `[z2] top`, `[z2] frame` 확인
- [ ] Claude Code 첫 마디:
  > `docs/zstack.md`, `docs/zstack/02-dom-parser.md`, `docs/zeta-map.md`, `docs/glossary.md`, `docs/todo.md` 읽고 단위 02 구현 시작하자

## 단위

각 단위 = 명세 → 구현 → 자동 검증 → 근거 → **이해 확인(질문 3개 + 직접 수정 1개)**. 기록은 `docs/zstack/NN-*.md`.

### 1차 목표 (지원 전 필수)

- [x] 01 프로젝트 뼈대
- [x] 02 제타 DOM 파서 + fixture 테스트 (FR-4, FR-6) — 12/5 이해 확인까지 완료
- [ ] 03 실시간 반영: DOM 감시, 스트리밍, background 메시징 (FR-5)
- [ ] 04 PiP 열고 닫기 (FR-3, FR-8)
- [ ] 05 PiP에서 메시지 보내기 (FR-7)
- [ ] 06 최소화 대응 (keepalive, Worker 시계)
- [ ] 07 Slack 테마

### 지원 준비

- [ ] 설명서 (기획 의도, zstack 과정, 단위 기록 링크)
- [ ] 시연 GIF 또는 영상 (대화 내용이 드러나지 않게)
- [ ] 결과 URL 정리 (GitHub 저장소)

### 남으면

- [ ] 08 Teams 테마 + 마지막 선택 기억 (FR-2)
- [ ] 09 활성화와 구조 변경 오류 안내 (FR-1)
- [ ] 10 보스 키 (FR-9)

## 밤샘 규칙

- 이해 확인은 머리가 맑을 때. 미루면 기록에 `미룸`이라고 표시하고 다음 날 첫 작업으로
- 단위 끝날 때마다 push
- 대화 내용은 로그, 기록, 커밋 어디에도 남기지 않는다

## 아직 모르는 것 (`docs/zeta-map.md` 5절)

- [ ] warm.html iframe이 생기는 조건
- [ ] "대화 프로필" 행의 정체
- [ ] `data-index`가 재생성·삭제 때도 시간 순서와 맞는지
- [ ] 무료 계정 광고 팝업이 응답 생성을 막는지
