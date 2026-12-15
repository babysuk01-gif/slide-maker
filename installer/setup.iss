; 슬라이드 메이커 설치 마법사 (Inno Setup 6) — 2026-12-16 사용자: "exe말고 설치마법사로 한번에 다운받게"
; 만들기: installer\build.ps1 (→ 드롭박스\슬라이드 메이커\SlideMaker-Setup.exe)
; 들어가는 것: 앱 본체(SlideMaker-win32-x64) + 코드 기록(.git, remote github) → 설치 후에도 켤 때마다 GitHub에서 업데이트
; 관리자 권한 없이 내 계정에만 설치(%LOCALAPPDATA%\Programs\SlideMaker). git이 없으면 같이 설치하고, 마지막에 GitHub(공개 저장소, 로그인 필요 없음)에서 최신 버전
#define AppName "슬라이드 메이커"
#define Src ".."
#define Exe "SlideMaker-win32-x64\SlideMaker.exe"

[Setup]
AppId={{8F3C2A51-6B7D-4E2A-9C11-5D4E3F2A1B70}
AppName={#AppName}
AppVersion=0.1.0
AppPublisher={#AppName}
DefaultDirName={userpf}\SlideMaker
DisableProgramGroupPage=yes
DisableDirPage=auto
PrivilegesRequired=lowest
OutputBaseFilename=SlideMaker-Setup
SetupIconFile={#Src}\SlideMaker-win32-x64\resources\app\icon.ico
UninstallDisplayIcon={app}\{#Exe}
UninstallDisplayName={#AppName}
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
CloseApplications=yes
RestartApplications=no

[Languages]
Name: "korean"; MessagesFile: "compiler:Languages\Korean.isl"

[Tasks]
Name: "desktopicon"; Description: "바탕 화면에 바로 가기 만들기"
Name: "startmenu"; Description: "시작 메뉴에 넣기"

[Files]
Source: "{#Src}\SlideMaker-win32-x64\*"; DestDir: "{app}\SlideMaker-win32-x64"; Excludes: "*.tmp-*"; Flags: recursesubdirs createallsubdirs ignoreversion
; git이 저장한 파일은 읽기 전용 → 다시 설치할 때 덮어쓰고, 지울 때도 지우게
Source: "{#Src}\.git\*"; DestDir: "{app}\.git"; Flags: recursesubdirs createallsubdirs ignoreversion overwritereadonly uninsremovereadonly
Source: "{#Src}\.gitignore"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#Src}\CLAUDE.md"; DestDir: "{app}"; Flags: ignoreversion
; installer 폴더도 git 기록과 같게 넣음 (빠지면 "고치는 중"으로 보여 업데이트를 안 받음)
Source: "{#Src}\installer\*"; DestDir: "{app}\installer"; Flags: ignoreversion

[Icons]
Name: "{userprograms}\{#AppName}"; Filename: "{app}\{#Exe}"; WorkingDir: "{app}\SlideMaker-win32-x64"; Tasks: startmenu
Name: "{userdesktop}\{#AppName}"; Filename: "{app}\{#Exe}"; WorkingDir: "{app}\SlideMaker-win32-x64"; Tasks: desktopicon

[Run]
Filename: "{app}\{#Exe}"; Description: "슬라이드 메이커 켜기"; Flags: nowait postinstall skipifsilent

[UninstallDelete]
; 업데이트로 받은 파일까지 지움 (작업 파일·설정은 다른 곳이라 그대로)
Type: filesandordirs; Name: "{app}"

[Code]
function FindGit(): String;
var c: array of String; i: Integer; rc: Integer;
begin
  Result := '';
  SetArrayLength(c, 3);
  c[0] := ExpandConstant('{commonpf64}\Git\cmd\git.exe');
  c[1] := ExpandConstant('{localappdata}\Programs\Git\cmd\git.exe');
  c[2] := ExpandConstant('{commonpf32}\Git\cmd\git.exe');
  for i := 0 to 2 do
    if FileExists(c[i]) then begin Result := c[i]; exit; end;
  if Exec(ExpandConstant('{cmd}'), '/c git --version', '', SW_HIDE, ewWaitUntilTerminated, rc) and (rc = 0) then Result := 'git';
end;

procedure Status(s: String);
begin
  WizardForm.StatusLabel.Caption := s;
  WizardForm.Update;
end;

procedure CurStepChanged(CurStep: TSetupStep);
var git: String; rc: Integer;
begin
  if CurStep <> ssPostInstall then exit;
  git := FindGit();
  if git = '' then begin
    // 앱이 스스로 업데이트하려면 git이 필요함
    if SuppressibleMsgBox('앱이 켤 때마다 스스로 업데이트하려면 "git"이라는 작은 도구가 필요해요.' + #13#10 + '지금 같이 설치할까요? (1~2분)', mbConfirmation, MB_YESNO, IDYES) = IDYES then begin
      Status('git 설치 중... (1~2분)');
      Exec('winget', 'install --id Git.Git -e --source winget --scope user --silent --accept-package-agreements --accept-source-agreements', '', SW_HIDE, ewWaitUntilTerminated, rc);
      git := FindGit();
      if git = '' then begin
        Exec('winget', 'install --id Git.Git -e --source winget --silent --accept-package-agreements --accept-source-agreements', '', SW_HIDE, ewWaitUntilTerminated, rc);
        git := FindGit();
      end;
      if git = '' then
        SuppressibleMsgBox('git을 설치하지 못했어요. 앱은 그대로 쓸 수 있지만 자동 업데이트는 안 돼요.' + #13#10 + 'https://git-scm.com 에서 git을 설치하면 그때부터 업데이트돼요.', mbInformation, MB_OK, IDOK);
    end;
  end;
  if git <> '' then begin
    // 최신 코드 받기 (공개 저장소라 로그인 없음, 로그인 창은 띄우지 않음. 인터넷이 없으면 넘어가고 나중에 켤 때 받음)
    Status('최신 버전을 받는 중...');
    if Exec(git, '-c credential.interactive=never -C "' + ExpandConstant('{app}') + '" fetch --quiet github', '', SW_HIDE, ewWaitUntilTerminated, rc) and (rc = 0) then
      Exec(git, '-C "' + ExpandConstant('{app}') + '" merge --ff-only --quiet github/main', '', SW_HIDE, ewWaitUntilTerminated, rc);
  end;
end;
