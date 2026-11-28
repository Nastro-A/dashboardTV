const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
    powerOff: () => ipcRenderer.invoke('powerOff')
})

contextBridge.exposeInMainWorld('launcherAPI', {
    readItems: () => ipcRenderer.invoke('readItems'),
    launchItem: (item) => ipcRenderer.invoke('launchItem', item)
})