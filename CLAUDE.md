# 슬라이드 메이커 (SlideMaker)

파워포인트처럼 쓰는 발표 자료 앱. 글자 메뉴 막대 + 한 줄 도구 모음, 왼쪽 슬라이드 목록(카드 묶음), 가운데 편집, 아래 메모. .slides 저장, PDF 내보내기.
**자세한 기능 설명·사용자 요청 기록은 `docs/기록.md`** (필요한 부분만 grep해서 읽기). 기능을 끝내면 기록은 거기에, 여기엔 꼭 필요한 한 줄만.

## 고치는 법
- 진짜 코드 = `SlideMaker-win32-x64/resources/app/` (asar 없음, 다시 빌드 안 함). 고치고 **commit하면** 켜진 앱이 스스로 새로고침(renderer·preload)/다시 시작(main.js·package.json).
- git(main) 한국어 commit. **post-commit hook이 GitHub로 push** → 다른 컴퓨터 앱은 켤 때마다 받아 감.
- **GitHub 저장소는 공개**: 코드·CLAUDE.md에 개인 정보(이메일, 개인 파일 이름, 사용자 요청 원문 등) 넣지 말 것. `docs/`는 .gitignore로 빠지고 자기만의 로컬 git으로 기록(`git -C docs ...`).
- 라이브러리: `resources/app`에서 `npm.cmd install`, import는 `../node_modules/...`. node_modules도 git에 기록(업데이트로 같이 감).
- 설치 마법사: `installer/build.ps1` → 드롭박스\슬라이드 메이커\SlideMaker-Setup.exe (Inno Setup). 큰 변화 뒤엔 다시 만들어 두기.

## 시험
- 사용자 앱은 두고 `APP_TEST_HIDE=1` + `SlideMaker.exe --user-data-dir=<scratchpad 폴더> --remote-debugging-port=9333` (화면 밖). 끝나면 그 프로세스만 명령줄로 찾아 끄기.
- 시험 창은 진짜 드롭박스·코드 업데이트를 안 건드림. 필요하면 `SLIDEMAKER_SYNC_DIR`(가짜 드롭박스 폴더)·`SLIDEMAKER_HOST`·`SLIDEMAKER_CODE_SYNC=1`. 충돌 질문은 IPC `test-answer`.
- `window.SM`에 시험용 함수(exportPptx(경로), addFolder(경로), loadFileText 등).

## 구조
- `main.js`: 창·app:// (응답에 `Cache-Control: no-store` 필수), 코드 감시·GitHub 업데이트(`codeSync`, 켤 때 한 번), 안전한 저장(`durableWrite`·`queued`·예비본 `userData\backups`), 드롭박스 공유(`설정\`·열린 파일 표시·연결된 폴더), 다른 쪽이 바꾼 파일 덮어쓰기 막기(`CHANGED_OUTSIDE`), 하나만 켜기, 화면 죽으면 다시 불러오기.
- `renderer/app.js`: 편집기 전체. `render.js` 슬라이드 그리기, `export.js` pptx·PDF, `update.js` 자동 반영.
- 문서: `{w,h,theme,slides:[{id,layout,bg,notes,hidden,card,alts,altCur,elements:[...]}],trash}`. 16:9 = 960×540(1 = 1pt). 안(1안·2안)은 지금 안이 슬라이드 자체, 나머지는 `alts`. 카드는 이어진 슬라이드의 같은 `card` id, 카드 제목은 `doc.cards[id].name`(없으면 첫 장 제목).
- userData = `%APPDATA%\슬라이드 메이커` (productName 따라감, 이름 바꾸지 말 것). autosave.json(+prev), layouts.json, folders.json, code-sync.json.
- 원고 = 슬라이드 안 `flow:true` 글(템플릿 manuscript, 새 슬라이드는 늘 원고). 쪽은 세로로 k×(doc.h+PAGE_GAP), 넘치는 줄 앞 `.pg-gap`(저장 안 함, `stripGaps`)·Ctrl+Enter `.pb`(저장됨). render.js `layoutFlow`/`flowLayout`/`renderSlide({page})`, 편집 화면 `updateFlowEditor`. 쇼 목록 항목은 {i,p}. pptx 내보내기는 뺌(PDF만).
- 목록 미리 보기는 슬라이드와 1:1이 아님(접힌 카드) → `thumbEl(i)`로 찾기.

- 프로젝트 탭: 지금 탭은 `doc`·`filePath` 등 변수에, 나머지는 `tabs[i]`에. 새로 열 때는 `openInTab`, 바꿀 때는 `goTab`(떠나기 전 `settle`로 저장을 끝냄). `loadDoc`은 지금 탭을 덮어씀.
