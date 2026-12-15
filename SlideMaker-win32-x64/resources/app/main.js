// 슬라이드 메이커 — 메인 프로세스
// 템플릿 기본 기능: app:// 프로토콜, 코드 변경 알림(새로고침/다시 시작), userData 경로.
const { app, BrowserWindow, ipcMain, protocol, dialog, clipboard, nativeImage, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
// 작업 표시줄이 Electron 기본 그림 대신 이 앱 아이콘을 쓰도록 고유 이름표를 붙임
if (process.platform === 'win32') app.setAppUserModelId('com.bamgo.slidemaker');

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
      // no-cache: 새로고침(코드 자동 반영) 때 예전 코드가 캐시에서 나오지 않게 (2026-12-13)
      return new Response(body, { headers: { 'Content-Type': MIME[path.extname(target).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache, no-store' } });
    } catch {
      return new Response('not found', { status: 404 });
    }
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1400, height: 880, minWidth: 900, minHeight: 560,
    backgroundColor: '#f4f3ef',
    title: '슬라이드 메이커',
    icon: path.join(__dirname, 'icon.ico'),
    autoHideMenuBar: true,
    ...(HIDE ? { x: -30000, y: -30000, show: false, skipTaskbar: true, focusable: false } : {}),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, ...(HIDE ? { backgroundThrottling: false } : {}) },
  });
  if (HIDE) { win.showInactive(); win.webContents.setAudioMuted(true); }
  else win.maximize();
  // 작업 표시줄에 고정할 때도 새 아이콘이 쓰이게 (고정 바로가기의 아이콘·이름 지정)
  if (process.platform === 'win32') win.setAppDetails({ appId: 'com.bamgo.slidemaker', appIconPath: path.join(__dirname, 'icon.ico'), appIconIndex: 0, relaunchCommand: '"' + process.execPath + '"', relaunchDisplayName: '슬라이드 메이커' });
  win.loadURL('app://app/renderer/index.html');
  // 창을 닫을 때: 먼저 화면에 "지금 내용 저장해" 하고, 저장이 끝나면 닫음 (입력하던 글이 사라지지 않게)
  let allowClose = false;
  win.on('close', (e) => {
    if (allowClose || win.webContents.isCrashed()) return;
    e.preventDefault();
    win.webContents.send('flush-before-close');
    setTimeout(() => { allowClose = true; if (!win.isDestroyed()) win.close(); }, 4000);   // 화면이 멈췄어도 4초 뒤엔 닫힘
  });
  win.allowClose = () => { allowClose = true; win.close(); };
}
ipcMain.handle('close-ready', (e) => { const w = BrowserWindow.fromWebContents(e.sender); if (w && w.allowClose) w.allowClose(); });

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

// ---------- 슬라이드 메이커: 파일 열기·저장·내보내기 ----------
const winOf = (e) => BrowserWindow.fromWebContents(e.sender);
const DOC_FILTERS = [{ name: '슬라이드 메이커 파일', extensions: ['slides'] }, { name: '모든 파일', extensions: ['*'] }];

async function writeAtomic(p, data) {
  const tmp = p + '.tmp-' + process.pid;
  await fsp.writeFile(tmp, data);
  await fsp.rename(tmp, p);
}

ipcMain.handle('file-open', async (e) => {
  const r = await dialog.showOpenDialog(winOf(e), { title: '열기', filters: DOC_FILTERS, properties: ['openFile'] });
  if (r.canceled || !r.filePaths[0]) return null;
  const p = r.filePaths[0];
  return { path: p, text: await fsp.readFile(p, 'utf8') };
});
ipcMain.handle('file-read', async (_e, p) => {
  try { return { path: p, text: await fsp.readFile(p, 'utf8') }; } catch { return null; }
});
// path가 없거나 saveAs면 저장 대화상자를 띄움. 저장한 경로를 돌려줌(취소하면 null).
ipcMain.handle('file-save', async (e, { path: p, text, saveAs, defaultName }) => {
  if (!p || saveAs) {
    const r = await dialog.showSaveDialog(winOf(e), { title: '다른 이름으로 저장', defaultPath: defaultName || '프레젠테이션.slides', filters: DOC_FILTERS });
    if (r.canceled || !r.filePath) return null;
    p = r.filePath;
  }
  await writeAtomic(p, text);
  return p;
});
// 내보내기: testPath가 있으면 대화상자 없이 그 경로에 씀(시험용)
async function askExportPath(e, defaultName, ext, label, testPath) {
  if (testPath) return testPath;
  const r = await dialog.showSaveDialog(winOf(e), { title: '내보내기', defaultPath: defaultName, filters: [{ name: label, extensions: [ext] }] });
  return r.canceled ? null : r.filePath;
}
ipcMain.handle('export-pptx', async (e, { bytes, defaultName, testPath }) => {
  const p = await askExportPath(e, defaultName, 'pptx', 'PowerPoint 프레젠테이션', testPath);
  if (!p) return null;
  await writeAtomic(p, Buffer.from(bytes));
  return p;
});
ipcMain.handle('export-pdf', async (e, { defaultName, testPath }) => {
  const p = await askExportPath(e, defaultName, 'pdf', 'PDF 문서', testPath);
  if (!p) return null;
  const data = await e.sender.printToPDF({ printBackground: true, preferCSSPageSize: true, margins: { marginType: 'none' } });
  await writeAtomic(p, data);
  return p;
});
ipcMain.handle('ask-save', async (e, name) => {
  const r = await dialog.showMessageBox(winOf(e), {
    type: 'question', buttons: ['저장', '저장 안 함', '취소'], defaultId: 0, cancelId: 2, noLink: true,
    title: '슬라이드 메이커', message: `'${name}'의 변경 내용을 저장할까요?`,
  });
  return ['save', 'discard', 'cancel'][r.response];
});
ipcMain.handle('show-in-folder', (_e, p) => shell.showItemInFolder(p));
ipcMain.handle('open-path', (_e, p) => shell.openPath(p));

// 자동 저장 (%APPDATA%\slidemaker\autosave.json) — 앱을 다시 켜면 하던 작업이 그대로 열림
const autosavePath = () => path.join(app.getPath('userData'), 'autosave.json');
ipcMain.handle('autosave-read', async () => { try { return await fsp.readFile(autosavePath(), 'utf8'); } catch { return null; } });
// 창이 사라지기 직전에 화면이 부르는 "바로 저장" (기다리지 않고 그 자리에서 씀)
ipcMain.on('save-sync', (e, { box, path: p, fileText, layouts }) => {
  try {
    const w = (f, d) => { fs.writeFileSync(f + '.tmp', d); fs.renameSync(f + '.tmp', f); };
    w(autosavePath(), box);
    if (p && fileText) w(p, fileText);
    if (layouts) w(layoutsPath(), layouts);
    e.returnValue = true;
  } catch (err) { console.error(err); e.returnValue = false; }
});
// 슬라이드 템플릿 (새 슬라이드 모양, 사용자가 고친 것) — %APPDATA%\slidemaker\layouts.json
const layoutsPath = () => path.join(app.getPath('userData'), 'layouts.json');
ipcMain.handle('layouts-read', async () => { try { return await fsp.readFile(layoutsPath(), 'utf8'); } catch { return null; } });
ipcMain.handle('layouts-write', async (_e, text) => { await writeAtomic(layoutsPath(), text); return true; });
ipcMain.handle('autosave-write', async (_e, text) => { await writeAtomic(autosavePath(), text); return true; });

// 클립보드 (그림 붙여넣기용)
// 탐색기에서 복사한 파일 목록 (CF_HDROP) → 경로들. 그림 파일을 Ctrl+C 한 경우 (2026-12-15 사용자: 복사한 그림 붙이기)
function clipboardFiles() {
  try {
    const buf = clipboard.readBuffer('CF_HDROP');
    if (buf && buf.length > 20) {
      const off = buf.readUInt32LE(0), wide = buf.readUInt32LE(16);
      const s = wide ? buf.slice(off).toString('utf16le') : buf.slice(off).toString('latin1');
      return s.split('\0').filter(Boolean);
    }
    const one = clipboard.readBuffer('FileNameW');
    if (one && one.length) return [one.toString('utf16le').replace(/\0+$/, '')].filter(Boolean);
  } catch {}
  return [];
}
const IMG_MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.bmp': 'image/bmp', '.svg': 'image/svg+xml' };
ipcMain.handle('clipboard-read', () => {
  const img = clipboard.readImage();
  const files = [];
  for (const f of clipboardFiles()) {
    const mime = IMG_MIME[path.extname(f).toLowerCase()];
    if (!mime) continue;
    try { files.push(`data:${mime};base64,` + fs.readFileSync(f).toString('base64')); } catch {}
    if (files.length >= 20) break;
  }
  // 그림 파일을 복사했으면 파일 내용 그대로 (움직이는 GIF도 살아 있게). 아니면 화면 그림.
  return { text: clipboard.readText(), image: files.length || img.isEmpty() ? null : img.toDataURL(), files };
});
ipcMain.handle('clipboard-write', (_e, text) => { clipboard.writeText(text); return true; });

// 슬라이드 쇼 전체 화면 (시험 모드에선 화면에 튀어나오지 않게 무시)
ipcMain.handle('set-fullscreen', (e, on) => { if (!HIDE) winOf(e)?.setFullScreen(!!on); return !HIDE; });

app.whenReady().then(() => {
  registerProtocol();
  createWindow();
  watchCode();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
