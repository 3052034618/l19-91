import React, { useState, useEffect, createContext, useContext, useCallback } from 'react'
import { Layout, Menu, Badge } from 'antd'
import {
  SearchOutlined,
  PlaySquareOutlined,
  FileTextOutlined
} from '@ant-design/icons'
import { AppData } from './types'
import { loadData, saveData } from './services/storage'
import KeywordTask from './pages/KeywordTask'
import VideoCards from './pages/VideoCards'
import WeeklyReport from './pages/WeeklyReport'

const { Header, Content } = Layout

interface AppContextType {
  data: AppData | null
  setData: React.Dispatch<React.SetStateAction<AppData | null>>
  refreshData: () => Promise<void>
  pendingCount: number
}

const AppContext = createContext<AppContextType>({
  data: null,
  setData: () => {},
  refreshData: async () => {},
  pendingCount: 0
})

export const useAppContext = () => useContext(AppContext)

const App: React.FC = () => {
  const [data, setData] = useState<AppData | null>(null)
  const [activeTab, setActiveTab] = useState('videos')

  const refreshData = useCallback(async () => {
    const loaded = await loadData()
    setData(loaded)
  }, [])

  useEffect(() => {
    refreshData()
  }, [refreshData])

  const pendingCount = data?.videos.filter(v => !v.judgment).length || 0

  const menuItems = [
    { key: 'keywords', icon: <SearchOutlined />, label: '关键词任务' },
    {
      key: 'videos',
      icon: (
        <Badge count={pendingCount} size="small" offset={[8, -2]}>
          <PlaySquareOutlined />
        </Badge>
      ),
      label: '视频卡片'
    },
    { key: 'report', icon: <FileTextOutlined />, label: '周报导出' }
  ]

  const renderPage = () => {
    if (!data) return null
    switch (activeTab) {
      case 'keywords':
        return <KeywordTask />
      case 'videos':
        return <VideoCards />
      case 'report':
        return <WeeklyReport />
      default:
        return <VideoCards />
    }
  }

  return (
    <AppContext.Provider value={{ data, setData, refreshData, pendingCount }}>
      <Layout className="app-layout">
        <Header className="app-header">
          <h1 className="app-title">🎓 校园舆情巡检工具</h1>
          <span className="app-subtitle">
            {data?.settings.schoolName || '请先设置学校信息'} · 宣传部学生助理工作平台
          </span>
          <Menu
            mode="horizontal"
            className="nav-menu"
            selectedKeys={[activeTab]}
            onClick={({ key }) => setActiveTab(key)}
            items={menuItems}
            style={{ minWidth: 400 }}
          />
        </Header>
        <Content className="app-content">{renderPage()}</Content>
      </Layout>
    </AppContext.Provider>
  )
}

export default App
