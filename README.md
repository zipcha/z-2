# z-2 — 제타 스텔스 메신저
<img alt="z-2" src="https://github.com/user-attachments/assets/bdb99614-cb31-48ca-8cac-6fde9e019e72" width="100%"/>

웹 [제타](https://zeta-ai.io)의 대화를 업무 메신저처럼 생긴 작은 창(Document Picture-in-Picture)에 띄워서, 그 창에서 대화를 이어갈 수 있게 해 주는 크롬 확장입니다.

> 제타 공식 확장이 아닌 개인 프로젝트입니다. 제타 API는 쓰지 않고, 브라우저에 그려진 화면(DOM)만 읽습니다. 대화 내용은 어디에도 저장하지 않습니다.

## 준비물

- 데스크톱 크롬 (Document Picture-in-Picture를 지원하는 116 이상)
- [Node.js](https://nodejs.org)와 npm (v26.15.0에서 개발)
- 제타(제타패스 가입) 계정

## 설치

```bash
git clone https://github.com/zipcha/z-2.git
cd z-2
npm install
npm run build      # dist/ 폴더에 확장이 만들어집니다
```

1. 크롬 주소창에 `chrome://extensions`를 엽니다.
2. 오른쪽 위 **개발자 모드**를 켭니다.
3. **압축해제된 확장 프로그램을 로드합니다**를 누르고 `dist/` 폴더를 고릅니다.
4. 이미 열려 있던 제타 탭은 새로고침합니다.

## 실행

1. [zeta-ai.io](https://zeta-ai.io)에서 대화방에 들어갑니다.
2. 오른쪽 아래의 **메신저로 보기** 버튼을 누르면 작은 창이 열립니다. 이 버튼은 대화방에서만 보입니다.
3. 작은 창에서 입력하고 Enter를 누르면 제타로 보내집니다. 제타 탭을 최소화해도 답장은 계속 작은 창으로 옵니다.

코드를 고친 뒤에는 `npm run build`를 다시 하고, `chrome://extensions`에서 확장의 새로고침 버튼을 누른 다음 제타 탭도 새로고침합니다.

## 테스트

```bash
npm test             # Vitest + jsdom
npm run typecheck    # TypeScript 타입 검사
```

## 더 보기

요구사항 [`docs/requirements.md`](docs/requirements.md) · 제타 구조 분석 [`docs/zeta-map.md`](docs/zeta-map.md) · 검증 프로세스 [`docs/zstack.md`](docs/zstack.md) · 단위별 기록 [`docs/zstack/`](docs/zstack/)
