# 설치 마법사 만들기 → 드롭박스\슬라이드 메이커\SlideMaker-Setup.exe
#   powershell -NoProfile -ExecutionPolicy Bypass -File installer\build.ps1 [-Out <폴더>]
# 필요: Inno Setup 6 (winget install JRSoftware.InnoSetup --scope user)
param([string]$Out)
$ErrorActionPreference = 'Stop'
$iscc = @("$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe", "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe", "$env:ProgramFiles\Inno Setup 6\ISCC.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $iscc) { throw 'Inno Setup이 없어요: winget install JRSoftware.InnoSetup --scope user' }
if (-not $Out) {
  $db = try { (Get-Content "$env:LOCALAPPDATA\Dropbox\info.json" -Raw | ConvertFrom-Json).personal.path } catch { "$env:USERPROFILE\Dropbox" }
  $Out = Join-Path $db '슬라이드 메이커'
}
$st = git -C (Split-Path $PSScriptRoot) status --porcelain --untracked-files=no
if ($st) { Write-Warning "commit 안 된 코드가 있어요 (설치 파일엔 지금 상태가 들어감):`n$st" }
& $iscc /Q "/O$Out" (Join-Path $PSScriptRoot 'setup.iss')
if ($LASTEXITCODE) { throw "설치 마법사 만들기 실패 ($LASTEXITCODE)" }
$f = Get-Item (Join-Path $Out 'SlideMaker-Setup.exe')
'{0}  ({1:N0} MB)' -f $f.FullName, ($f.Length / 1MB)
