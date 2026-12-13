// 슬라이드 메이커 — 메인 프로세스
// 템플릿 기본 기능: app:// 프로토콜, 코드 변경 알림(새로고침/다시 시작), userData 경로.
const { app, BrowserWindow, ipcMain, protocol } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;

// 시험용 실행 (2026-12-12): 환경 변수 APP_TEST_HIDE=1이면 창을 화면 밖에, 포커스 없이, 작업 표시줄에도 안 보이게, 소리 끄고 띄움.
// Claude가 고치면서 띄우는 시험 창이 사용자 주 모니터 작업을 방해하지 않게. 보통 실행엔 아무 영향 없음. CDP 검사·스크린샷은 그대로 됨.
const HIDE = process.env.APP_TEST_HIDE === '1';
if (HIDE) app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');   // 화면 밖이어도 그리기·타이머가 멈추지 않게

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg',
};

function inside(base, target) {
  const rel = path.relative(base, target);
  return rel && !rel.startsWith('..') && !path.isAbsolute(rel);
}

// app://app/...  -> 이 앱 폴더의 파일
// app://data/... -> userData 폴더 (%APPDATA%\slidemaker)
function registerProtocol() {
  protocol.handle('app', async (req) => {
    const url = new URL(req.url);
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    const base = url.host === 'app' ? __dirname : url.host === 'data' ? app.getPath('userData') : null;
    const target = base && path.join(base, rel);
    if (!target || !inside(base, target)) return new Response('forbidden', { status: 403 });
    try {
      const body = await fsp.readFile(target);
      return new Response(body, { headers: { 'Content-Type': MIME[path.extname(target).toLowerCase()] || 'application/octet-stream' } });
    } catch {
      return new Response('not found', { status: 404 });
    }
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1100, height: 760, minWidth: 600, minHeight: 400,
    backgroundColor: '#14161c',
    title: '슬라이드 메이커',
    autoHideMenuBar: true,
    ...(HIDE ? { x: -30000, y: -30000, show: false, skipTaskbar: true, focusable: false } : {}),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, ...(HIDE ? { backgroundThrottling: false } : {}) },
  });
  if (HIDE) { win.showInactive(); win.webContents.setAudioMuted(true); }
  win.loadURL('app://app/renderer/index.html');
}

// ---------- 코드 변경 알림 ----------
// 앱 폴더의 코드가 바뀌면 창에 알려 줌 → 창(update.js)이 바로 저장하고 스스로 반영 (2026-12-13부터 버튼 없음).
//   renderer/*, preload.js 등 -> 'reload'  (창 새로고침)
//   main.js, package.json     -> 'restart' (앱 다시 시작)
// 2026-12-12: 고치는 중간마다 말고 일이 다 끝났을 때 한 번만 → 프로젝트 폴더에 git이 있으면(만드는 컴퓨터)
//   파일이 바뀐 건 기억만 하고, commit이 생기면(.git/logs/HEAD가 바뀜) 그때 알림. 코드가 안 바뀐 commit엔 안 뜸.
//   git이 없으면(나눠 받은 컴퓨터) 예전처럼 바뀌자마자(0.7초 뒤).
function watchCode() {
  let pending = null;
  let timer = null;
  const CODE_EXT = new Set(['.js', '.mjs', '.html', '.css', '.json']);
  const gitDir = path.resolve(__dirname, '..', '..', '..', '.git');   // <프로젝트>\<이름>-win32-x64\resources\app → <프로젝트>\.git
  const gitMode = fs.existsSync(path.join(gitDir, 'logs', 'HEAD'));
  const send = () => {
    if (pending) for (const w of BrowserWindow.getAllWindows()) w.webContents.send('code-changed', pending);
    pending = null;
  };
  try {
    fs.watch(__dirname, { recursive: true }, (_evt, filename) => {
      if (!filename) return;
      const f = filename.replace(/\\/g, '/');
      if (f.startsWith('node_modules/') || f.startsWith('.')) return;
      if (!CODE_EXT.has(path.extname(f).toLowerCase())) return;
      const kind = f === 'main.js' || f === 'package.json' ? 'restart' : 'reload';
      if (pending !== 'restart') pending = kind;
      if (!gitMode) { clearTimeout(timer); timer = setTimeout(send, 700); }
    });
    if (gitMode) fs.watch(path.join(gitDir, 'logs'), (_evt, f) => {
      if (f !== 'HEAD') return;
      clearTimeout(timer); timer = setTimeout(send, 1500);   // commit이 끝나고 조금 뒤
    });
  } catch (err) {
    console.warn('code watch unavailable', err);
  }
}
ipcMain.handle('relaunch', () => { app.relaunch(); app.exit(0); });
ipcMain.handle('app-version', () => app.getVersion());

app.whenReady().then(() => {
  registerProtocol();
  createWindow();
  watchCode();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
