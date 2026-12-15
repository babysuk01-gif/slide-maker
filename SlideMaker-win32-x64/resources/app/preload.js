const { contextBridge, ipcRenderer } = require('electron');
const call = (ch) => (...a) => ipcRenderer.invoke(ch, ...a);
contextBridge.exposeInMainWorld('api', {
  appVersion: call('app-version'),
  relaunch: call('relaunch'),
  onCodeChanged: (cb) => ipcRenderer.on('code-changed', (_e, kind) => cb(kind)),
  // 슬라이드 메이커
  fileOpen: call('file-open'),
  fileRead: call('file-read'),
  fileSave: call('file-save'),
  backupList: call('backup-list'),
  backupRead: call('backup-read'),
  backupFolder: call('backup-folder'),
  exportPptx: call('export-pptx'),
  exportPdf: call('export-pdf'),
  onFlushBeforeClose: (cb) => ipcRenderer.on('flush-before-close', () => cb()),
  saveSync: (data) => ipcRenderer.sendSync('save-sync', data),
  closeReady: call('close-ready'),
  askSave: call('ask-save'),
  showInFolder: call('show-in-folder'),
  openPath: call('open-path'),
  autosaveRead: call('autosave-read'),
  autosaveWrite: call('autosave-write'),
  layoutsRead: call('layouts-read'),
  layoutsWrite: call('layouts-write'),
  clipboardRead: call('clipboard-read'),
  clipboardWrite: call('clipboard-write'),
  setFullScreen: call('set-fullscreen'),
});
