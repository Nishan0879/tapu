const { contextBridge, ipcRenderer, webUtils } = require('electron');
contextBridge.exposeInMainWorld('orla', {
  do: (name, arg) => ipcRenderer.invoke('do', name, arg),
  drag: id => ipcRenderer.send('drag', id),
  pathOf: file => webUtils.getPathForFile(file),
  on: (ch, fn) => { if (['state', 'live', 'level', 'pop', 'blur', 'leave', 'toggle'].includes(ch)) ipcRenderer.on(ch, (_, d) => fn(d)); }
});
