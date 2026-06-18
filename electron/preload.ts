import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  readJsonFile: (fileName: string) => ipcRenderer.invoke('read-json-file', fileName),
  writeJsonFile: (fileName: string, content: any) => ipcRenderer.invoke('write-json-file', fileName, content),
  exportTextFile: (defaultName: string, content: string) => ipcRenderer.invoke('export-text-file', defaultName, content)
})
