import { AppData, VideoItem, KeywordGroup, WeekReport } from '../types'
import { generateMockData } from './mockData'

const DATA_FILE = 'campus_opinion_data.json'

declare global {
  interface Window {
    electronAPI?: {
      readJsonFile: (fileName: string) => Promise<any>
      writeJsonFile: (fileName: string, content: any) => Promise<{ success: boolean; error?: any }>
      exportTextFile: (defaultName: string, content: string) => Promise<{ success: boolean; filePath?: string; error?: any }>
    }
  }
}

const defaultData: AppData = {
  keywordGroups: [],
  videos: [],
  reports: [],
  settings: {
    schoolName: '',
    lastUpdated: new Date().toISOString()
  }
}

export async function loadData(): Promise<AppData> {
  if (window.electronAPI) {
    const data = await window.electronAPI.readJsonFile(DATA_FILE)
    if (data) {
      return data as AppData
    }
  }
  
  const localData = localStorage.getItem(DATA_FILE)
  if (localData) {
    return JSON.parse(localData) as AppData
  }
  
  const mockData = generateMockData()
  await saveData(mockData)
  return mockData
}

export async function saveData(data: AppData): Promise<void> {
  data.settings.lastUpdated = new Date().toISOString()
  
  if (window.electronAPI) {
    await window.electronAPI.writeJsonFile(DATA_FILE, data)
  }
  
  localStorage.setItem(DATA_FILE, JSON.stringify(data))
}

export async function saveVideos(videos: VideoItem[]): Promise<AppData> {
  const data = await loadData()
  data.videos = videos
  await saveData(data)
  return data
}

export async function saveKeywordGroups(groups: KeywordGroup[]): Promise<AppData> {
  const data = await loadData()
  data.keywordGroups = groups
  await saveData(data)
  return data
}

export async function saveReports(reports: WeekReport[]): Promise<AppData> {
  const data = await loadData()
  data.reports = reports
  await saveData(data)
  return data
}

export async function updateVideoJudgment(
  videoId: string,
  judgment: VideoItem['judgment']
): Promise<AppData> {
  const data = await loadData()
  const videoIndex = data.videos.findIndex(v => v.id === videoId)
  if (videoIndex !== -1) {
    data.videos[videoIndex].judgment = judgment
    await saveData(data)
  }
  return data
}

export async function exportReport(defaultName: string, content: string): Promise<{ success: boolean; filePath?: string }> {
  if (window.electronAPI) {
    return await window.electronAPI.exportTextFile(defaultName, content)
  }
  
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = defaultName
  a.click()
  URL.revokeObjectURL(url)
  return { success: true }
}

export function formatNumber(num: number): string {
  if (num >= 10000) {
    return (num / 10000).toFixed(1) + 'w'
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'k'
  }
  return num.toString()
}
