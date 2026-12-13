const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  appVersion: () => ipcRenderer.invoke('app-version'),
  relaunch: () => ipcRenderer.invoke('relaunch'),
  onCodeChanged: (cb) => ipcRenderer.on('code-changed', (_e, kind) => cb(kind)),
});
