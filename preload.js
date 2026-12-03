const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  cmd: (name, arg) => ipcRenderer.invoke('cmd', name, arg),
  on: (ch, fn) => ipcRenderer.on(ch, (_e, d) => fn(d)),
});
