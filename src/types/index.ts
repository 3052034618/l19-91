export type JudgmentTag = 
  | 'normal'        // 普通讨论
  | 'misunderstand'  // 误解扩散
  | 'negative'       // 负面情绪
  | 'need_modify'    // 需删改沟通
  | 'rumor'          // 疑似造谣

export interface JudgmentTagInfo {
  key: JudgmentTag
  label: string
  color: string
  description: string
}

export const JUDGMENT_TAGS: JudgmentTagInfo[] = [
  { key: 'normal', label: '普通讨论', color: '#52c41a', description: '正常校园话题讨论，无负面影响' },
  { key: 'misunderstand', label: '误解扩散', color: '#faad14', description: '存在信息偏差，可能引发误导' },
  { key: 'negative', label: '负面情绪', color: '#fa541c', description: '带有明显不满或抱怨情绪' },
  { key: 'need_modify', label: '需删改沟通', color: '#722ed1', description: '内容存在问题，需联系发布者处理' },
  { key: 'rumor', label: '疑似造谣', color: '#f5222d', description: '信息真实性存疑，需进一步核实' }
]

export interface KeywordGroup {
  id: string
  name: string
  category: 'school' | 'college' | 'activity' | 'landmark' | 'slang'
  keywords: string[]
  createdAt: string
  updatedAt: string
}

export const KEYWORD_CATEGORIES = [
  { key: 'school', label: '学校简称', icon: '🏫', placeholder: '如：清华、北大、武大' },
  { key: 'college', label: '学院名', icon: '📚', placeholder: '如：新闻学院、计算机学院' },
  { key: 'activity', label: '活动名', icon: '🎉', placeholder: '如：百团大战、迎新晚会、校运会' },
  { key: 'landmark', label: '校内地标', icon: '🏛️', placeholder: '如：图书馆、樱花大道、老校门' },
  { key: 'slang', label: '常见黑话', icon: '💬', placeholder: '如：卷、yyds、破防、emo' }
]

export interface VideoItem {
  id: string
  title: string
  coverUrl: string
  author: string
  platform: string
  publishTime: string
  viewCount: number
  likeCount: number
  commentCount: number
  shareCount: number
  hotScore: number
  matchedKeywords: string[]
  commentHotWords: { word: string; count: number }[]
  privacyRelated: boolean
  privacyNote?: string
  judgment?: {
    tag: JudgmentTag
    disputePoints: string
    operator: string
    operatedAt: string
  }
  taskDate: string
  createdAt: string
}

export interface WeekReport {
  id: string
  startDate: string
  endDate: string
  topVideos: VideoItem[]
  sentimentSummary: string
  responseSuggestions: string
  generatedAt: string
}

export interface AppData {
  keywordGroups: KeywordGroup[]
  videos: VideoItem[]
  reports: WeekReport[]
  settings: {
    schoolName: string
    lastUpdated: string
  }
}
