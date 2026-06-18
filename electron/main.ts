import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import path from 'path'
import fs from 'fs'

const isDev = !app.isPackaged

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    title: '校园舆情巡检工具',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      preload: path.join(__dirname, 'preload.js')
    }
  })

  if (isDev) {
    win.loadURL('http://localhost:5173')
    win.webContents.openDevTools()
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  return win
}

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

const getUserDataPath = () => {
  const basePath = app.getPath('userData')
  const dataDir = path.join(basePath, 'data')
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true })
  }
  return dataDir
}

ipcMain.handle('read-json-file', async (_event, fileName: string) => {
  const filePath = path.join(getUserDataPath(), fileName)
  try {
    if (!fs.existsSync(filePath)) {
      return null
    }
    const data = fs.readFileSync(filePath, 'utf-8')
    return JSON.parse(data)
  } catch (error) {
    console.error('读取文件失败:', error)
    return null
  }
})

ipcMain.handle('write-json-file', async (_event, fileName: string, content: any) => {
  const filePath = path.join(getUserDataPath(), fileName)
  try {
    fs.writeFileSync(filePath, JSON.stringify(content, null, 2), 'utf-8')
    return { success: true }
  } catch (error) {
    console.error('写入文件失败:', error)
    return { success: false, error }
  }
})

ipcMain.handle('export-text-file', async (_event, defaultName: string, content: string) => {
  const result = await dialog.showSaveDialog({
    title: '导出周报',
    defaultPath: defaultName,
    filters: [{ name: '文本文件', extensions: ['txt', 'docx'] }]
  })

  if (result.canceled || !result.filePath) {
    return { success: false }
  }

  try {
    fs.writeFileSync(result.filePath, content, 'utf-8')
    return { success: true, filePath: result.filePath }
  } catch (error) {
    console.error('导出文件失败:', error)
    return { success: false, error }
  }
})
