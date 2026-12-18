// 슬라이드 메이커 — 메인 프로세스
// 템플릿 기본 기능: app:// 프로토콜, 코드 변경 알림(새로고침/다시 시작), userData 경로.
const { app, BrowserWindow, ipcMain, protocol, dialog, clipboard, nativeImage, shell, powerMonitor } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
// 앱을 두 번 켜면 두 창이 서로의 저장을 덮어씀 → 하나만 켜지고, 또 켜면 이미 켜진 창을 앞으로 (시험 창은 따로 데이터 폴더라 상관없음)
if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }
app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.show(); w.focus(); } });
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

// ---------- 드롭박스로 데스크톱·노트북 같이 쓰기 (2026-12-16 사용자) ----------
// 드롭박스\슬라이드 메이커\
//   app-code.git   앱 코드(git). 고치고 commit하면 여기로 보내고(post-commit), 다른 컴퓨터 앱이 받아서 스스로 새로워짐(codeSync)
//   설정\          템플릿(layouts.json)·글자 기본값(settings.json)·지금 열린 파일 표시(열린 파일\<컴퓨터>.json)
//   작업 파일\      .slides 저장 기본 폴더
// 시험 창(APP_TEST_HIDE)은 진짜 드롭박스를 건드리지 않음: SLIDEMAKER_SYNC_DIR로 가짜 폴더를 줄 때만 씀
const os = require('os');
const { execFile } = require('child_process');
const HOST = process.env.SLIDEMAKER_HOST || os.hostname();
function dropboxRoot() {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(process.env.LOCALAPPDATA || '', 'Dropbox', 'info.json'), 'utf8'));
    const p = j.personal?.path || j.business?.path;
    if (p && fs.existsSync(p)) return p;
  } catch {}
  const d = path.join(os.homedir(), 'Dropbox');
  return fs.existsSync(d) ? d : null;
}
const SYNC = process.env.SLIDEMAKER_SYNC_DIR || (HIDE ? null : (() => { const d = dropboxRoot(); return d && path.join(d, '슬라이드 메이커'); })());
const SYNC_BASE = SYNC && path.dirname(SYNC);          // 드롭박스 맨 위 (두 컴퓨터에서 같은 파일인지 비교하는 기준)
const sharedDir = SYNC && path.join(SYNC, '설정');
const workDir = SYNC && path.join(SYNC, '작업 파일');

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
  // 화면 부분이 갑자기 죽으면(메모리 부족 등) 저절로 다시 열기 → 자동 보관본에서 하던 작업이 되살아남
  let crashes = 0;
  win.webContents.on('render-process-gone', (_e, d) => {
    if (d.reason === 'clean-exit' || win.isDestroyed()) return;
    console.error('화면이 멈춤:', d.reason);
    if (++crashes > 3) return;   // 계속 죽으면 무한 반복하지 않게
    setTimeout(() => { if (!win.isDestroyed()) win.webContents.reload(); }, 500);
  });
  // 화면이 한참 응답이 없으면 물어봄
  let asking = false;
  win.on('unresponsive', async () => {
    if (asking || HIDE) return; asking = true;
    const r = await dialog.showMessageBox(win, { type: 'warning', buttons: ['조금 더 기다리기', '다시 불러오기'], defaultId: 0, cancelId: 0, noLink: true,
      title: '슬라이드 메이커', message: '화면이 응답하지 않아요.', detail: '다시 불러와도 몇 초 전까지의 작업은 자동 보관본에서 되살아나요.' });
    asking = false;
    if (r.response === 1 && !win.isDestroyed()) win.webContents.forcefullyCrashPage();
  });
  // Windows를 끄거나 로그아웃할 때도 마지막 내용 저장
  win.on('query-session-end', () => { if (!win.isDestroyed()) win.webContents.send('flush-now'); });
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

// ---------- 안전한 저장 (2026-12-15 사용자: 저장하던 순간 건물 전기가 나가 파일 속이 전부 0으로 비어 버림) ----------
// 예전: 임시 파일에 쓰고 바로 바꿔치기 → Windows가 내용을 디스크에 다 쓰기 전에 전기가 나가면 이름만 바뀌고 속이 빔.
// 지금: ① 임시 파일에 쓰고 fsync(디스크에 끝까지 쓴 것 확인) ② 다시 읽어 똑같은지 검사 ③ 바꿔치기.
//       그리고 .slides는 바꾸기 전 멀쩡한 이전 내용을 userData\backups\에 예비본으로 남김(5분에 하나, 파일마다 최근 40개).
//       자동 보관본(autosave.json)도 바로 전 것을 autosave.prev.json으로 남김.
const BACKUP_EVERY = 5 * 60 * 1000, BACKUP_KEEP = 40, lastBackupAt = new Map();
const backupRoot = () => path.join(app.getPath('userData'), 'backups');
function goodJson(buf) {
  if (!buf || !buf.length) return false;
  try { const o = JSON.parse(Buffer.isBuffer(buf) ? buf.toString('utf8') : buf); return !!o && typeof o === 'object'; } catch { return false; }
}
function backupDirOf(p) {
  const h = require('crypto').createHash('md5').update(path.resolve(p).toLowerCase()).digest('hex').slice(0, 8);
  const base = path.basename(p).replace(/\.slides$/i, '').replace(/[\\/:*?"<>|]/g, '_').slice(0, 60);
  return path.join(backupRoot(), base + '__' + h);
}
const stamp = (d = new Date()) => { const z = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}-${z(d.getMinutes())}-${z(d.getSeconds())}`; };
function listBackups(p) {
  try {
    const dir = backupDirOf(p);
    return fs.readdirSync(dir).filter((f) => f.endsWith('.slides')).sort().reverse()
      .map((f) => { const st = fs.statSync(path.join(dir, f)); return { file: path.join(dir, f), when: st.mtimeMs, size: st.size }; });
  } catch { return []; }
}
// 지금 있는 파일(p)이 멀쩡하면 예비본으로 복사해 둠
async function keepBackup(p, kind) {
  try {
    if (kind === 'autosave') {
      const prev = p.replace(/\.json$/, '.prev.json');
      let st = null; try { st = await fsp.stat(prev); } catch {}
      if (st && Date.now() - st.mtimeMs < 30000) return;
      const cur = await fsp.readFile(p).catch(() => null);
      if (goodJson(cur)) await durableWrite(prev, cur);
      return;
    }
    if (kind !== 'doc') return;
    const key = path.resolve(p).toLowerCase();
    if (Date.now() - (lastBackupAt.get(key) || 0) < BACKUP_EVERY) return;   // 폴더를 매번 뒤지지 않게 기억
    const dir = backupDirOf(p), list = listBackups(p);
    if (list.length && Date.now() - list[0].when < BACKUP_EVERY) { lastBackupAt.set(key, list[0].when); return; }
    lastBackupAt.set(key, Date.now());
    const cur = await fsp.readFile(p).catch(() => null);
    if (!goodJson(cur)) return;   // 이미 깨진 건 예비본으로 안 남김
    await fsp.mkdir(dir, { recursive: true });
    await durableWrite(path.join(dir, stamp() + '.slides'), cur);
    await fsp.writeFile(path.join(dir, '원래 파일 위치.txt'), p, 'utf8').catch(() => {});
    for (const old of listBackups(p).slice(BACKUP_KEEP)) await fsp.rm(old.file, { force: true });
  } catch (err) { console.warn('예비본을 남기지 못함', err); }
}
// 디스크에 끝까지 쓰고(fsync) 다시 읽어 확인한 뒤 바꿔치기
let tmpNo = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// OneDrive·백신이 파일을 잠깐 잡고 있으면 바꿔치기가 실패함 → 조금 기다렸다 다시 (최대 약 3초)
async function renameRetry(a, b) {
  for (let i = 0; ; i++) {
    try { return await fsp.rename(a, b); }
    catch (err) { if (i >= 8 || !['EPERM', 'EBUSY', 'EACCES'].includes(err.code)) throw err; await sleep(100 + i * 60); }
  }
}
async function durableWrite(p, data) {
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
  const tmp = `${p}.tmp-${process.pid}-${++tmpNo}`;
  try {
    const fh = await fsp.open(tmp, 'w');
    try { await fh.writeFile(buf); await fh.sync(); } finally { await fh.close(); }
    const back = await fsp.readFile(tmp);
    if (!back.equals(buf)) throw new Error('저장한 내용을 다시 확인하지 못했어요');
    await renameRetry(tmp, p);
  } catch (err) {
    await fsp.rm(tmp, { force: true }).catch(() => {});
    throw friendlyError(err);
  }
}
function friendlyError(err) {
  const m = { ENOSPC: '저장 공간(디스크)이 꽉 찼어요', EPERM: '파일이 다른 프로그램(OneDrive·백신 등)에 잡혀 있거나 쓸 권한이 없어요', EBUSY: '파일이 다른 프로그램에 잡혀 있어요',
    EACCES: '이 폴더에 쓸 권한이 없어요', ENOENT: '폴더를 찾을 수 없어요 (USB를 뺐거나 폴더를 옮겼을 수 있어요)', EROFS: '읽기 전용 위치라 쓸 수 없어요' }[err.code];
  if (!m) return err;
  const e = new Error(m); e.code = err.code; return e;
}
// 같은 파일에 동시에 쓰지 않게 한 줄로 세움 (Ctrl+S와 자동 저장이 겹칠 때)
const writeQueue = new Map();
function queued(p, job) {
  const key = path.resolve(p).toLowerCase();
  const next = (writeQueue.get(key) || Promise.resolve()).catch(() => {}).then(job);
  writeQueue.set(key, next);
  next.finally(() => { if (writeQueue.get(key) === next) writeQueue.delete(key); }).catch(() => {});
  return next;
}
async function writeAtomic(p, data, kind) {
  return queued(p, async () => {
    if (kind) await keepBackup(p, kind);
    await durableWrite(p, data);
  });
}
function durableWriteSync(p, data) {
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
  const tmp = `${p}.tmp-${process.pid}-${++tmpNo}`;
  try {
    const fd = fs.openSync(tmp, 'w');
    try { let off = 0; while (off < buf.length) off += fs.writeSync(fd, buf, off, buf.length - off); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    if (!fs.readFileSync(tmp).equals(buf)) throw new Error('저장 확인 실패');
    for (let i = 0; ; i++) {
      try { fs.renameSync(tmp, p); break; }
      catch (err) { if (i >= 5 || !['EPERM', 'EBUSY', 'EACCES'].includes(err.code)) throw err; const t = Date.now() + 80; while (Date.now() < t); }
    }
  } catch (err) { try { fs.rmSync(tmp, { force: true }); } catch {} throw err; }
}
// 열 때 파일이 깨져 있으면 예비본 목록을 같이 돌려줌
const withBackups = (p, text) => (goodJson(text) ? { path: p, text } : { path: p, text, broken: true, backups: listBackups(p) });
ipcMain.handle('backup-list', (_e, p) => (p ? listBackups(p) : []));
ipcMain.handle('backup-read', async (_e, f) => {
  const root = path.resolve(backupRoot()) + path.sep;
  if (!path.resolve(f).startsWith(root)) return null;   // 예비본 폴더 안의 파일만
  try { return await fsp.readFile(f, 'utf8'); } catch { return null; }
});
ipcMain.handle('backup-folder', (_e, p) => { const d = p ? backupDirOf(p) : backupRoot(); fs.mkdirSync(d, { recursive: true }); shell.openPath(d); });

// 다른 컴퓨터(드롭박스)나 다른 프로그램이 파일을 바꿨는지: 내가 마지막으로 읽거나 쓴 때의 크기·시각과 비교
const known = new Map();
const kkey = (p) => path.resolve(p).toLowerCase();
async function remember(p) { try { const s = await fsp.stat(p); known.set(kkey(p), { size: s.size, mtimeMs: s.mtimeMs }); } catch {} }
function rememberSync(p) { try { const s = fs.statSync(p); known.set(kkey(p), { size: s.size, mtimeMs: s.mtimeMs }); } catch {} }
const differs = (k, s) => s.size !== k.size || Math.abs(s.mtimeMs - k.mtimeMs) > 1;
async function changedOutside(p) { const k = known.get(kkey(p)); if (!k) return false; try { return differs(k, await fsp.stat(p)); } catch { return false; } }
function changedOutsideSync(p) { const k = known.get(kkey(p)); if (!k) return false; try { return differs(k, fs.statSync(p)); } catch { return false; } }
const CHANGED = 'CHANGED_OUTSIDE';
let testAnswer = 'both';
ipcMain.handle('test-answer', (_e, a) => { if (HIDE) testAnswer = a; });
const docDefault = (name) => { if (!workDir) return name; try { fs.mkdirSync(workDir, { recursive: true }); } catch {} return path.join(workDir, name); };

ipcMain.handle('file-open', async (e) => {
  const r = await dialog.showOpenDialog(winOf(e), { title: '열기', defaultPath: workDir && fs.existsSync(workDir) ? workDir : undefined, filters: DOC_FILTERS, properties: ['openFile'] });
  if (r.canceled || !r.filePaths[0]) return null;
  const p = r.filePaths[0];
  const text = await fsp.readFile(p, 'utf8'); await remember(p);
  return withBackups(p, text);
});
ipcMain.handle('file-read', async (_e, p) => {
  try { const text = await fsp.readFile(p, 'utf8'); await remember(p); return withBackups(p, text); } catch { return null; }
});
// path가 없거나 saveAs면 저장 대화상자를 띄움. 저장한 경로를 돌려줌(취소하면 null).
// 다른 쪽에서 바뀐 파일은 덮어쓰지 않고 CHANGED_OUTSIDE 오류 → 화면이 어떻게 할지 물어봄 (force면 그냥 씀)
ipcMain.handle('file-save', async (e, { path: p, text, saveAs, defaultName, force }) => {
  if (!p || saveAs) {
    const r = await dialog.showSaveDialog(winOf(e), { title: '다른 이름으로 저장', defaultPath: docDefault(defaultName || '프레젠테이션.slides'), filters: DOC_FILTERS });
    if (r.canceled || !r.filePath) return null;
    p = r.filePath; force = true;
  }
  await queued(p, async () => {
    if (!force && await changedOutside(p)) throw new Error(CHANGED);
    await keepBackup(p, 'doc');
    await durableWrite(p, text);
    await remember(p);
  });
  return p;
});
// 지금 열린 파일을 지켜봄: 다른 컴퓨터가 고친 게 드롭박스로 내려오면 화면에 알림
let watching = null;
ipcMain.handle('watch-file', (e, p) => {
  if (watching) fs.unwatchFile(watching);
  watching = p || null;
  if (!p) return;
  const wc = e.sender;
  fs.watchFile(p, { interval: 2000 }, async () => {
    if (await changedOutside(p) && !wc.isDestroyed()) wc.send('file-changed-outside', p);
  });
});
ipcMain.handle('conflict-ask', async (e, { name, computer }) => {
  if (HIDE) return testAnswer;   // 시험 창: 대화상자 대신 정해 둔 답
  const r = await dialog.showMessageBox(winOf(e), {
    type: 'warning', noLink: true, defaultId: 2, cancelId: 2, title: '슬라이드 메이커',
    buttons: ['다른 쪽 것 불러오기', '내 것으로 덮어쓰기', '둘 다 남기기'],
    message: `'${name}'이(가) ${computer ? `"${computer}" 컴퓨터에서` : '다른 곳에서'} 고쳐졌어요.`,
    detail: '이 컴퓨터에도 아직 저장 안 된 고친 내용이 있어요.\n\n· 다른 쪽 것 불러오기: 이쪽 고친 내용은 Ctrl+Z로 되돌릴 수 있어요\n· 내 것으로 덮어쓰기: 다른 쪽에서 고친 내용이 사라져요 (예비본엔 남음)\n· 둘 다 남기기: 내 것을 "사본" 파일로 따로 저장하고 다른 쪽 것을 불러와요',
  });
  return ['theirs', 'mine', 'both'][r.response];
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
ipcMain.handle('autosave-read', async () => {
  for (const f of [autosavePath(), autosavePath().replace(/\.json$/, '.prev.json')]) {   // 깨졌으면 바로 전 보관본
    try { const t = await fsp.readFile(f, 'utf8'); if (goodJson(t)) return t; } catch {}
  }
  return null;
});
// 창이 사라지기 직전에 화면이 부르는 "바로 저장" (기다리지 않고 그 자리에서 씀)
ipcMain.on('save-sync', (e, { box, path: p, fileText, layouts }) => {
  try {
    const w = (f, d) => durableWriteSync(f, d);   // 꺼지기 직전에도 디스크에 끝까지 씀
    w(autosavePath(), box);
    if (p && fileText && !changedOutsideSync(p)) { w(p, fileText); rememberSync(p); }   // 다른 쪽에서 바뀌었으면 파일은 두고 자동 보관본에만
    if (layouts) { w(layoutsPath(), layouts); if (layoutsShared()) try { w(layoutsShared(), layouts); } catch {} }
    e.returnValue = true;
  } catch (err) { console.error(err); e.returnValue = false; }
});
// 슬라이드 템플릿 (새 슬라이드 모양, 사용자가 고친 것) — %APPDATA%\slidemaker\layouts.json
const layoutsPath = () => path.join(app.getPath('userData'), 'layouts.json');
// 드롭박스가 있으면 드롭박스\슬라이드 메이커\설정\layouts.json을 두 컴퓨터가 같이 씀 (이 컴퓨터 것도 사본으로 남김)
const layoutsShared = () => sharedDir && path.join(sharedDir, 'layouts.json');
ipcMain.handle('layouts-read', async () => {
  let local = null;
  try { local = await fsp.readFile(layoutsPath(), 'utf8'); } catch {}
  if (layoutsShared()) {
    try { const t = await fsp.readFile(layoutsShared(), 'utf8'); if (goodJson(t)) return t; } catch {}
    if (local) { try { await fsp.mkdir(sharedDir, { recursive: true }); await writeAtomic(layoutsShared(), local); } catch {} }   // 처음: 이 컴퓨터 템플릿을 올림
  }
  return local;
});
ipcMain.handle('layouts-write', async (_e, text) => {
  await writeAtomic(layoutsPath(), text);
  if (layoutsShared()) { await fsp.mkdir(sharedDir, { recursive: true }); await writeAtomic(layoutsShared(), text); }
  return true;
});
// 글자 기본값 같은 설정 (드롭박스\슬라이드 메이커\설정\settings.json)
ipcMain.handle('shared-settings-read', async () => { if (!sharedDir) return null; try { return await fsp.readFile(path.join(sharedDir, 'settings.json'), 'utf8'); } catch { return null; } });
ipcMain.handle('shared-settings-write', async (_e, text) => { if (!sharedDir) return false; await fsp.mkdir(sharedDir, { recursive: true }); await writeAtomic(path.join(sharedDir, 'settings.json'), text); return true; });
ipcMain.handle('sync-info', () => ({ on: !!SYNC, dir: SYNC, work: workDir, host: HOST }));

// 연결된 폴더 (2026-12-16 사용자: 드롭박스 폴더를 연결해서 그 안 파일을 골라 바로 쓰기)
// 드롭박스 안 폴더 → 드롭박스 맨 위부터의 상대 경로로 설정\folders.json (두 컴퓨터가 같은 목록, 사용자 폴더 이름이 달라도 됨)
// 드롭박스 밖 폴더 → 이 컴퓨터만 userData\folders.json
const sharedFolders = () => sharedDir && path.join(sharedDir, 'folders.json');
const localFolders = () => path.join(app.getPath('userData'), 'folders.json');
const readJsonList = (f) => { try { const v = JSON.parse(fs.readFileSync(f, 'utf8')); return Array.isArray(v) ? v : null; } catch { return null; } };
const writeJsonList = async (f, v) => { await fsp.mkdir(path.dirname(f), { recursive: true }); await writeAtomic(f, JSON.stringify(v, null, 1)); };
const dbxRel = (p) => { if (!SYNC_BASE) return null; const r = path.relative(SYNC_BASE, path.resolve(p)); return r && !r.startsWith('..') && !path.isAbsolute(r) ? r.replace(/\\/g, '/') : null; };
async function scanSlides(dir, depth = 0, out = [], base = dir) {
  if (out.length >= 200) return out;
  let ents = [];
  try { ents = await fsp.readdir(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of ents) {
    if (e.name.startsWith('.') || e.name.startsWith('~')) continue;
    const f = path.join(dir, e.name);
    if (e.isDirectory() && depth < 2) await scanSlides(f, depth + 1, out, base);
    else if (e.isFile() && /\.slides$/i.test(e.name)) {
      try { const st = await fsp.stat(f); out.push({ path: f, name: e.name.replace(/\.slides$/i, ''), sub: path.relative(base, dir).replace(/\\/g, '/'), mtime: st.mtimeMs }); } catch {}
    }
  }
  return out;
}
async function folderList() {
  let shared = sharedFolders() ? readJsonList(sharedFolders()) : null;
  if (sharedFolders() && !shared) { shared = [dbxRel(workDir)].filter(Boolean); try { await writeJsonList(sharedFolders(), shared); } catch {} }   // 처음엔 "작업 파일" 하나
  const items = [...(shared || []).map((rel) => ({ rel, path: path.join(SYNC_BASE, rel), shared: true })),
    ...(readJsonList(localFolders()) || []).map((p) => ({ path: p, shared: false }))];
  for (const it of items) {
    it.name = path.basename(it.path);
    it.missing = !fs.existsSync(it.path);
    it.files = it.missing ? [] : (await scanSlides(it.path)).sort((a, b) => b.mtime - a.mtime);
  }
  return items;
}
ipcMain.handle('folders-list', () => folderList());
ipcMain.handle('folder-add', async (e, testPath) => {
  let p = HIDE ? testPath : null;
  if (!p) {
    const r = await dialog.showOpenDialog(winOf(e), { title: '연결할 폴더 고르기', defaultPath: SYNC_BASE || undefined, properties: ['openDirectory', 'createDirectory'] });
    if (r.canceled || !r.filePaths[0]) return null;
    p = r.filePaths[0];
  }
  const rel = dbxRel(p);
  if (rel && sharedFolders()) { const L = readJsonList(sharedFolders()) || []; if (!L.includes(rel)) await writeJsonList(sharedFolders(), [...L, rel]); }
  else { const L = readJsonList(localFolders()) || []; if (!L.some((x) => kkey(x) === kkey(p))) await writeJsonList(localFolders(), [...L, p]); }
  return p;
});
ipcMain.handle('folder-remove', async (_e, p) => {
  const rel = dbxRel(p);
  if (rel && sharedFolders()) await writeJsonList(sharedFolders(), (readJsonList(sharedFolders()) || []).filter((x) => x !== rel));
  await writeJsonList(localFolders(), (readJsonList(localFolders()) || []).filter((x) => kkey(x) !== kkey(p)));
  return true;
});
ipcMain.handle('path-exists', (_e, p) => fs.existsSync(p));

// 지금 어느 컴퓨터가 어떤 파일을 열고 있는지 (설정\열린 파일\<컴퓨터 이름>.json, 1분마다 "살아 있음" 표시)
// 컴퓨터마다 자기 파일만 써서 드롭박스 충돌이 안 남. 경로는 드롭박스 맨 위부터의 상대 경로로 비교(사용자 폴더 이름이 달라도 같은 파일)
const openDir = () => sharedDir && path.join(sharedDir, '열린 파일');
const relKey = (p) => {
  if (!p || !SYNC_BASE) return null;
  const r = path.relative(SYNC_BASE, path.resolve(p));
  return r && !r.startsWith('..') && !path.isAbsolute(r) ? r.replace(/\\/g, '/').toLowerCase() : null;
};
let myOpen = null;
function writePresence() {
  if (!openDir()) return;
  try { fs.mkdirSync(openDir(), { recursive: true }); fs.writeFileSync(path.join(openDir(), HOST + '.json'), JSON.stringify({ computer: HOST, at: Date.now(), files: myOpen ? [myOpen] : [] })); } catch {}
}
ipcMain.handle('presence-set', (_e, p) => { const k = relKey(p); if (k !== myOpen) { myOpen = k; writePresence(); } });
ipcMain.handle('presence-check', async (_e, p) => {
  const k = relKey(p), dir = openDir();
  if (!k || !dir) return [];
  const out = [];
  for (const f of await fsp.readdir(dir).catch(() => [])) {
    if (!f.endsWith('.json') || f === HOST + '.json') continue;
    try {
      const o = JSON.parse(await fsp.readFile(path.join(dir, f), 'utf8'));
      const ago = Date.now() - o.at;
      if (o.files?.includes(k) && ago < 5 * 60 * 1000) out.push({ computer: o.computer, ago });   // 5분 넘게 소식이 없으면 꺼진 걸로
    } catch {}
  }
  return out;
});

// 앱 코드 업데이트: GitHub(remote "github", 2026-12-16 사용자: 코드는 GitHub로)과 맞춤. 없으면 예전 드롭박스 app-code.git(remote "dropbox")
// GitHub 확인은 앱을 켤 때마다 한 번 (2026-12-16 사용자: 하루 한 번 → "킬 때마다"로 바꿈). 켜져 있는 동안엔 다시 확인하지 않음
// 마지막 확인 결과는 userData\code-sync.json에 남김
// (commit하면 post-commit hook이 바로 GitHub로 올리는 건 그대로)
// 이 컴퓨터가 뒤처졌고 고치는 중인 파일이 없으면 받아서(fast-forward) → watchCode가 알아채고 앱이 스스로 새로워짐
// 이 컴퓨터가 앞서 있으면(여기서 commit) 보냄. 양쪽이 따로 고쳤으면 건드리지 않음
const ROOT = path.resolve(__dirname, '..', '..', '..');
let GIT = null;
function findGit() {
  if (GIT) return GIT;
  const c = ['git', path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Git', 'cmd', 'git.exe'), path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Git', 'cmd', 'git.exe')];
  for (const g of c) { try { require('child_process').execFileSync(g, ['--version'], { windowsHide: true, stdio: 'ignore' }); return (GIT = g); } catch {} }
  return null;
}
// 로그인 창·암호 묻기는 절대 안 띄움 (공개 저장소라 필요 없음, 못 받으면 조용히 넘어감)
const GIT_QUIET = { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' };
const git = (args) => new Promise((res, rej) => execFile(findGit(), ['-c', 'credential.interactive=never', '-C', ROOT, ...args], { windowsHide: true, timeout: 120000, env: GIT_QUIET }, (err, out, eo) => (err ? rej(new Error(String(eo || err.message).trim())) : res(String(out).trim()))));
let syncing = null, lastSync = null, REMOTE = null;
async function pickRemote() {
  const list = (await git(['remote'])).split(/\s+/);
  return ['github', 'dropbox'].find((r) => list.includes(r)) || null;
}
async function codeSync() {
  if (HIDE && process.env.SLIDEMAKER_CODE_SYNC !== '1') return { state: 'off' };   // 시험 창은 진짜 코드를 받지 않음
  if (!fs.existsSync(path.join(ROOT, '.git')) || !findGit()) return { state: 'no-git' };
  const R = REMOTE = await pickRemote();
  if (!R) return { state: 'no-remote' };
  await git(['fetch', R, '--quiet']);
  const head = await git(['rev-parse', 'HEAD']);
  const remote = await git(['rev-parse', '--verify', '--quiet', R + '/main']).catch(() => '');
  if (!remote) { await git(['push', '--quiet', R, 'HEAD:main']); return { state: 'pushed', remote: R }; }
  if (head === remote) return { state: 'same' };
  const behind = +(await git(['rev-list', '--count', `HEAD..${R}/main`]));
  const ahead = +(await git(['rev-list', '--count', `${R}/main..HEAD`]));
  if (behind && !ahead) {
    if (await git(['status', '--porcelain', '--untracked-files=no'])) return { state: 'busy' };   // 이 컴퓨터에서 코드를 고치는 중
    await git(['merge', '--ff-only', '--quiet', R + '/main']);
    return { state: 'updated', n: behind, remote: R };
  }
  if (ahead && !behind) { await git(['push', '--quiet', R, 'HEAD:main']); return { state: 'pushed', n: ahead, remote: R }; }
  return { state: 'diverged' };
}
function runCodeSync() {
  if (!syncing) syncing = codeSync().then((r) => { lastSync = { ...r, at: Date.now() }; return lastSync; })
    .catch((err) => { console.warn('코드 맞추기 실패:', err.message); return (lastSync = { state: 'error', msg: err.message, at: Date.now() }); })
    .finally(() => { syncing = null; });
  return syncing;
}
ipcMain.handle('code-sync', () => runCodeSync());
const syncStamp = () => path.join(app.getPath('userData'), 'code-sync.json');
function startupCodeSync() {
  runCodeSync().then((r) => { if (r.state !== 'error') try { fs.writeFileSync(syncStamp(), JSON.stringify({ at: Date.now(), state: r.state })); } catch {} });
}
function startCodeSync() {
  setTimeout(startupCodeSync, 5000);   // 창이 뜬 뒤 조금 있다가 (켜는 속도에 영향 없게)
  // 드롭박스 쪽이면 새 코드가 내려올 때 바로 (app-code.git\refs\heads가 바뀜)
  pickRemote().then((r) => (r === 'dropbox' ? git(['remote', 'get-url', 'dropbox']) : Promise.reject())).then((u) => {
    let t = null;
    try { fs.watch(path.join(u, 'refs', 'heads'), () => { clearTimeout(t); t = setTimeout(runCodeSync, 5000); }); } catch {}
  }).catch(() => {});
}
ipcMain.handle('autosave-write', async (_e, text) => { await writeAtomic(autosavePath(), text, 'autosave'); return true; });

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
  return { text: clipboard.readText(), html: clipboard.readHTML(), image: files.length || img.isEmpty() ? null : img.toDataURL(), files };
});
ipcMain.handle('clipboard-write', (_e, text) => { clipboard.writeText(text); return true; });

// 슬라이드 쇼 전체 화면 (시험 모드에선 화면에 튀어나오지 않게 무시)
ipcMain.handle('set-fullscreen', (e, on) => { if (!HIDE) winOf(e)?.setFullScreen(!!on); return !HIDE; });

app.whenReady().then(() => {
  registerProtocol();
  createWindow();
  watchCode();
  // 절전·화면 잠금 직전에 마지막 내용 저장 (노트북 덮개를 닫을 때 등)
  const flushAll = () => BrowserWindow.getAllWindows().forEach((w) => { if (!w.isDestroyed()) w.webContents.send('flush-now'); });
  powerMonitor.on('suspend', flushAll);
  powerMonitor.on('lock-screen', flushAll);
  if (SYNC) { writePresence(); setInterval(writePresence, 60 * 1000); }
  if (findGit()) startCodeSync();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('will-quit', () => { if (myOpen) { myOpen = null; writePresence(); } });   // 끌 때 "열려 있음" 표시를 지움
