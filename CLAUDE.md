# 슬라이드 메이커 (SlideMaker)

파워포인트처럼 쓰는 발표 자료 만들기 앱. 스크리브너식 글자 메뉴 막대 + 한 줄 도구 모음, 슬라이드 템플릿 편집(%APPDATA%\slidemaker\layouts.json), 왼쪽 슬라이드 목록, 가운데 편집 화면, 아래 메모.
텍스트·도형·선·그림·표, 테마 8개, 화면 전환, 슬라이드 쇼(F5), 자동 저장, `.slides` 파일 저장/열기, **.pptx·PDF로 내보내기**. (.pptx 열기는 아직 없음)

## 코드 위치와 수정 방법
- 만든 날: 2026-12-13, 템플릿 `~/.claude/templates/electron-app`에서 시작.
- **진짜 코드 = `SlideMaker-win32-x64/resources/app/`** (asar 안 씀 → exe가 켤 때마다 이 파일을 읽음). 여기서 직접 고친다. 다시 빌드할 필요 없음.
- 사용자는 바탕화면 `슬라이드 메이커.lnk` → `SlideMaker.exe`로 실행.
- **자동 반영:** main.js `watchCode()`가 앱 폴더를 감시 → 코드가 바뀐 뒤 **commit하면** 켜져 있는 창이 **바로 스스로** 저장 → 새로고침/다시 시작(고치는 중간엔 안 바뀜). **일을 끝내면 꼭 commit** (그래야 반영됨).
  renderer/·preload.js = 새로고침, main.js·package.json = 다시 시작. 버튼 없음(사용자 요청 2026-12-13: "바로 새로고침해버려"). 한글 조합 중인 한 글자만 기다림.
  반영 뒤 스크롤·입력 칸 커서는 자동으로 되살림. 저장할 게 있으면 `window.beforeAppUpdate = async () => {...}`, 더 되살릴 게 있으면(열린 문서 등) `window.afterAppUpdate = () => {...}`. 코드 = renderer/update.js.
- **변경 기록 = 이 폴더 루트의 git** (main). 고칠 때마다 한국어 메시지로 commit. 작성자는 local config.
- 테스트: 사용자 앱은 그대로 두고 **`APP_TEST_HIDE=1`** 환경 변수를 붙여 `SlideMaker.exe --user-data-dir=<임시 폴더> --remote-debugging-port=<포트>`로 따로 띄움.
  (APP_TEST_HIDE=1 = 창이 화면 밖에 포커스 없이·작업 표시줄 없이·소리 꺼서 뜸 → 사용자 작업 방해 안 함. CDP 검사·스크린샷은 됨. 사용자 화면에 보여 줘야 할 때만 묻고 빼기)
  끝나면 그 테스트 프로세스만 종료(명령줄의 임시 폴더로 찾기).
- 라이브러리가 필요하면 `resources/app`에서 `npm.cmd install <패키지>` → import는 `../node_modules/...` 상대 경로 (import map은 CSP에 막힘).

## 데이터
- `%APPDATA%\slidemaker\` (package.json의 name). name을 바꾸면 저장 위치가 바뀌어 데이터가 사라지니 그대로 둘 것.

## 구조
- `main.js`: 창, `app://` 프로토콜(app/ = 앱 파일, data/ = userData), 코드 변경 감시.
- `preload.js`: `window.api`.
- `renderer/`: index.html · style.css · update.js(업데이트 알림, 손대지 않아도 됨)
  - `app.js`: 편집기 전체(상태·실행 취소·선택/이동/크기/회전·글자 편집·메뉴·도구 모음 명령·템플릿 편집(tplMode)·슬라이드 쇼·파일). 시험용 `window.SM`.
  - 슬라이드 안(1안·2안·3안, 2026-12-15 사용자: 스크리브너처럼 페이지마다 여러 안): 지금 보는 안은 슬라이드 자체(elements·bg·layout·notes), 나머지는 `s.alts[i]`에 보관, `s.alts[s.altCur]`엔 이름만. 그래서 쇼·내보내기는 손댈 필요 없음. 슬라이드 위 탭(#altBar), 슬라이드 메뉴 → 안, Ctrl+Alt+N 새 안, Alt+←/→ 바꾸기. 안이 하나면 `alts` 없음.
  - 분할 보기(2026-12-15 사용자: 두 창, 둘 다 고치기 · 고르기는 슬라이드 목록에서): 편집기는 하나(.center), 다른 창 #splitPane은 그림(renderSlide)만. `splitT={id,alt}` = 다른 창 내용, `splitAct` L/R = 편집기 자리. 다른 창을 누르면 `splitActivate`가 편집기를 그 자리로 옮기고(.workspace.split-r로 순서 바꿈) 그 슬라이드·안을 엶. 목록에서 고른 슬라이드는 고치는 창으로. 다른 창 슬라이드는 목록에 점선(.split-other). Ctrl+\, 상태 줄 버튼, 보기 메뉴. 오른쪽 너비 `splitW`(--splitW).
  - 휴지통(2026-12-15 사용자): Delete로 지운 개체·슬라이드·안은 `doc.trash`(파일 안, 최근 40개)로. 편집 메뉴 → 휴지통…에서 되살리기·영구 삭제·비우기. 빈 글 상자는 안 넣음.
  - 안전한 저장(2026-12-15 사용자: 저장 중 건물 전기가 나가 .slides 속이 전부 0이 됨): main.js `durableWrite` = 임시 파일에 쓰고 fsync → 다시 읽어 비교 → 바꿔치기. .slides는 바꾸기 전 멀쩡한 이전 내용을 `%APPDATA%\슬라이드 메이커\backups\<이름>__<해시>\`에 5분마다 하나(최근 40개). autosave.json은 autosave.prev.json도 남기고 읽을 때 깨졌으면 prev로. 깨진 파일을 열면 가장 최근 예비본으로 되살릴지 물어봄, 파일 메뉴 → 예비본(자동 백업)에서 시간 골라 되돌리기(Ctrl+Z 됨). 주의: userData는 productName 따라 `%APPDATA%\슬라이드 메이커` (slidemaker 아님).
  - 마무리 대비(2026-12-15 사용자: 모두 대비한 최적화): 앱은 하나만 켜짐(requestSingleInstanceLock, 시험 창은 데이터 폴더가 달라 괜찮음). 같은 파일 쓰기는 한 줄로(`queued`), 임시 파일 이름은 매번 다름, OneDrive·백신 잠금(EPERM/EBUSY)은 다시 시도, 오류는 쉬운 말(`friendlyError`). 저장이 막히면 제목 옆 빨간 경고 + 5초마다 다시 시도. 화면이 죽으면 저절로 다시 불러옴(render-process-gone), 응답 없으면 물어봄. 절전·잠금·Windows 끄기 직전 저장(flush-now). 실행 취소 기록은 그림을 번호로만(`packImg`/`imgPool`) + 합계 150MB 한도, 5MB 넘는 큰 파일은 자동 저장 간격을 늘림. 휴지통 30MB 넘으면 오래된 것부터. 27MB(그림 40장) 시험: 고칠 때 48→6ms, 메모리 약 2GB→33MB.
  - **연결된 폴더 (2026-12-16 사용자: 드롭박스 폴더를 연결해서 그 안 파일로 바로 글쓰기):** 시작 화면 '☁ 연결된 폴더'(최근 파일 위) + 파일 메뉴 → 연결된 폴더. 폴더마다 .slides 목록(하위 2단계, 최근 고친 순, 8개 + 모두 보기), ＋ 새 파일(저장 창 없이 그 폴더에 만들어 엶 `newFileIn`), 폴더 열기, ✕ 연결 끊기(파일은 그대로). main `folders-list/folder-add/folder-remove`: 드롭박스 안 폴더는 설정\folders.json에 드롭박스 기준 상대 경로(두 컴퓨터 같은 목록, 처음엔 작업 파일), 밖이면 userData\folders.json(이 컴퓨터만). 창에 돌아오면 목록 새로 읽음. 시험 창에선 `SM.addFolder(경로)`로 대화상자 없이.
  - **설치 마법사 (2026-12-16 사용자: "exe말고 설치마법사로 한번에"):** `installer\setup.iss`(Inno Setup 6, 사용자 계정에 winget으로 설치됨) + `installer\build.ps1` → `드롭박스\슬라이드 메이커\SlideMaker-Setup.exe`(약 111MB). 관리자 권한 없이 `%LOCALAPPDATA%\Programs\SlideMaker`, 바탕 화면·시작 메뉴, 앱 본체 + `.git`(remote github, 읽기 전용 덮어쓰기) + installer 폴더(빠지면 작업 트리가 "고치는 중"이라 업데이트 안 받음). git 없으면 winget으로 같이 설치, 마지막에 fetch+ff(로그인 없음). 지우기는 Windows 앱 목록. **코드를 많이 고쳤으면 build.ps1로 다시 만들어 두기**(안 해도 설치 후 켤 때 GitHub에서 최신으로 받음). node_modules도 git에 기록함(새 라이브러리도 업데이트로 감). 예전 setup-laptop.ps1·github.txt는 지움.
    시험: `/VERYSILENT /SUPPRESSMSGBOXES /DIR=<scratchpad> /TASKS=""`로 설치 → 옛 버전으로 돌려 켜면 받음 → `unins000.exe /VERYSILENT`로 지움 (사용자 바탕 화면 바로 가기는 원래 OneDrive 앱 것).
  - **앱 코드는 GitHub로 (2026-12-16 사용자: "git hub를 말한거야"):** remote `github`(**공개 저장소** — 다른 사람도 로그인 없이 업데이트 받음, 그래서 코드·CLAUDE.md에 개인 정보(이메일·개인 파일 이름 등) 넣지 말 것. git은 로그인 창을 절대 안 띄움 `GIT_QUIET`)가 있으면 그쪽이 우선 — 저장소 https://github.com/babysuk01-gif/slide-maker (main). `codeSync` 확인은 **앱을 켤 때마다 한 번**(사용자 요청: 하루 한 번 → 켤 때마다, `startupCodeSync` 켜고 5초 뒤, 켜져 있는 동안엔 안 봄, 결과는 userData\code-sync.json), post-commit hook이 commit마다 github로 push. 노트북 설치는 설치 마법사(아래). 드롭박스 app-code.git·remote `dropbox`는 GitHub로 바꾸면서 지움(아래 기록은 예전 것).
  - **드롭박스로 데스크톱·노트북 같이 쓰기 (2026-12-16 사용자: OneDrive 말고 드롭박스, 앱 코드는 git으로):** `드롭박스\슬라이드 메이커\` = `app-code.git`(bare, 이 저장소의 remote `dropbox`, `.git/hooks/post-commit`이 commit마다 push) · `설정\`(layouts.json·settings.json(textDefaults+at, 나중 것이 이김)·`열린 파일\<컴퓨터>.json` 1분마다 살아 있음) · `작업 파일\`(저장·열기 창 기본 폴더) · `setup-laptop.ps1`+`노트북 설치 (더블클릭).cmd`(git 없으면 winget, 드롭박스 맨 위 `슬라이드 메이커.zip`을 `%USERPROFILE%\슬라이드 메이커`에 풀고 dropbox/main으로 맞춤, hook·바로 가기) · `읽어 주세요.txt`.
    main.js `codeSync`: 켤 때 15초 뒤·5분마다·app-code.git\refs\heads 바뀔 때 fetch → 뒤처졌고 작업 트리가 깨끗하면 ff-merge(→ watchCode가 새로고침), 앞서면 push, 갈라지면 둠. 파일 덮어쓰기 막기: 마지막으로 읽고 쓴 크기·시각(`known`)과 다르면 file-save가 `CHANGED_OUTSIDE` → 화면 `resolveConflict`(다른 쪽 것/내 것/둘 다 = "(컴퓨터 사본).slides"). 열린 파일은 watchFile → 안 고친 상태면 저절로 불러옴(Ctrl+Z 가능). 켤 때도 파일과 비교.
    시험: 시험 창은 진짜 드롭박스·코드를 안 건드림. `SLIDEMAKER_SYNC_DIR`(가짜 폴더)·`SLIDEMAKER_HOST`(컴퓨터 이름)·`SLIDEMAKER_CODE_SYNC=1`일 때만 씀, 충돌 질문은 IPC `test-answer`로. 시험 창 두 개(포트 9333/9334)로 확인함, 진짜 노트북으로는 아직.
  - `render.js`: 슬라이드 그리기(편집·미리 보기·쇼·PDF 공용), 테마·도형 모양.
  - `export.js`: pptx 만들기(pptxgenjs) · PDF 인쇄 화면.
  - `vendor/pptxgen.bundle.js`: pptxgenjs 브라우저용 파일(node_modules에서 복사해 git에 넣음).
- 좌표: 16:9 = 960×540, 1단위 = 1pt(1/72인치) → pptx로 그대로 옮겨짐. 4:3 = 720×540.
- 문서 구조: `{w,h,theme,slides:[{layout,bg,notes,hidden,transition,elements:[{type:text|shape|image|table, x,y,w,h,rot, html|shape|src|cells, ...}]}]}`.
  개체 틀은 `ph`(안내 글), 제목은 `role:'title'`. 색이 null이면 테마 색을 따름. 자동 저장 = `%APPDATA%\slidemaker\autosave.json`.
- main.js의 app:// 응답에 `Cache-Control: no-store` 필수(없으면 새로고침해도 예전 코드가 캐시에서 나와 자동 반영이 안 됨, 2026-12-13 확인).
- 시험 때 내보내기는 `SM.exportPptx(경로)`, `SM.exportPdf(경로)`로 대화상자 없이 가능.
