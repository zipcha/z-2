// 빌드 스크립트: src/의 TypeScript를 content script 파일로 묶고, manifest를 복사해서 dist/에 크롬용 확장을 만든다.
import { build } from 'esbuild';
import { copyFile, mkdir, rm } from 'node:fs/promises';

const outdir = 'dist';

// 매번 비우고 새로 만든다 (지난 빌드의 남은 파일이 섞이지 않게)
await rm(outdir, { recursive: true, force: true });
await mkdir(outdir, { recursive: true });

await build({
  // 진입점 하나가 결과 파일 하나가 된다: src/top/index.ts → dist/top.js
  entryPoints: {
    top: 'src/top/index.ts',
    frame: 'src/frame/index.ts',
    background: 'src/background/index.ts',
    keepalive: 'src/keepalive/index.ts',
  },
  outdir,
  bundle: true, // import한 파일을 한 파일로 합친다 (content script는 import를 쓸 수 없다)
  format: 'iife', // 전역을 더럽히지 않게 즉시 실행 함수로 감싼다
  target: 'chrome120',
  sourcemap: 'inline', // 크롬 개발자 도구에서 원래 .ts 코드로 디버깅할 수 있게
  logLevel: 'info',
});

await copyFile('src/manifest.json', `${outdir}/manifest.json`);
console.log(`built → ${outdir}/`);
