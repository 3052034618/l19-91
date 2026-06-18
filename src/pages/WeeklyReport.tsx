import React, { useState, useMemo } from 'react'
import {
  Card,
  Button,
  Space,
  DatePicker,
  Statistic,
  Row,
  Col,
  Table,
  Tag,
  Progress,
  Form,
  Input,
  message,
  Tooltip,
  Divider,
  Alert,
  Popconfirm
} from 'antd'
import {
  FileTextOutlined,
  DownloadOutlined,
  FireOutlined,
  ExclamationCircleOutlined,
  RiseOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  CopyOutlined,
  ReloadOutlined,
  WarningOutlined,
  TagsOutlined,
  CommentOutlined
} from '@ant-design/icons'
import dayjs, { Dayjs } from 'dayjs'
import { useAppContext } from '../App'
import { VideoItem, JudgmentTag, JUDGMENT_TAGS } from '../types'
import { exportReport, saveReports } from '../services/storage'
import { v4 as uuidv4 } from 'uuid'

const { RangePicker } = DatePicker
const { TextArea } = Input

interface SentimentStat {
  tag: JudgmentTag | 'pending'
  label: string
  color: string
  count: number
  percent: number
  trend: 'up' | 'down' | 'stable'
}

const WeeklyReport: React.FC = () => {
  const { data, setData } = useAppContext()
  const [form] = Form.useForm()

  const defaultRange: [Dayjs, Dayjs] = [
    dayjs().startOf('week'),
    dayjs().endOf('week')
  ]
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs]>(defaultRange)
  const [reportText, setReportText] = useState('')
  const [isGenerated, setIsGenerated] = useState(false)

  if (!data) return null

  const weekVideos = useMemo(() => {
    if (!dateRange) return []
    const start = dateRange[0].startOf('day')
    const end = dateRange[1].endOf('day')
    return data.videos
      .filter(v => {
        const t = dayjs(v.publishTime)
        return t.isAfter(start) && t.isBefore(end)
      })
      .sort((a, b) => b.hotScore - a.hotScore)
  }, [data.videos, dateRange])

  const top10Videos = useMemo(() => weekVideos.slice(0, 10), [weekVideos])

  const sentimentStats = useMemo((): SentimentStat[] => {
    const total = weekVideos.length || 1
    const stats: Record<string, number> = {
      normal: 0,
      misunderstand: 0,
      negative: 0,
      need_modify: 0,
      rumor: 0,
      pending: 0
    }

    weekVideos.forEach(v => {
      if (v.judgment) {
        stats[v.judgment.tag]++
      } else {
        stats.pending++
      }
    })

    const result: SentimentStat[] = []
    JUDGMENT_TAGS.forEach(t => {
      const count = stats[t.key] || 0
      result.push({
        tag: t.key,
        label: t.label,
        color: t.color,
        count,
        percent: Math.round((count / total) * 100),
        trend: count > 3 ? 'up' : count < 1 ? 'down' : 'stable'
      })
    })
    result.push({
      tag: 'pending',
      label: '待研判',
      color: '#faad14',
      count: stats.pending,
      percent: Math.round((stats.pending / total) * 100),
      trend: stats.pending > weekVideos.length * 0.3 ? 'up' : 'stable'
    })

    return result
  }, [weekVideos])

  const summaryStats = useMemo(() => {
    const totalViews = weekVideos.reduce((s, v) => s + v.viewCount, 0)
    const totalComments = weekVideos.reduce((s, v) => s + v.commentCount, 0)
    const privacyCount = weekVideos.filter(v => v.privacyRelated).length
    const avgHot = weekVideos.length ? Math.round(weekVideos.reduce((s, v) => s + v.hotScore, 0) / weekVideos.length) : 0
    const judgedCount = weekVideos.filter(v => v.judgment).length
    const judgeProgress = weekVideos.length ? Math.round((judgedCount / weekVideos.length) * 100) : 0

    return { totalViews, totalComments, privacyCount, avgHot, judgeProgress, judgedCount }
  }, [weekVideos])

  const topKeywords = useMemo(() => {
    const kwCount: Record<string, number> = {}
    weekVideos.forEach(v => {
      v.matchedKeywords.forEach(kw => {
        kwCount[kw] = (kwCount[kw] || 0) + 1
      })
      v.commentHotWords.forEach(cw => {
        kwCount[cw.word] = (kwCount[cw.word] || 0) + Math.ceil(cw.count / 100)
      })
    })
    return Object.entries(kwCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15)
      .map(([word, count]) => ({ word, count }))
  }, [weekVideos])

  const generateDefaultSuggestions = () => {
    const highRiskVideos = weekVideos.filter(v =>
      v.judgment?.tag === 'rumor' || v.judgment?.tag === 'need_modify'
    )
    const negativeVideos = weekVideos.filter(v => v.judgment?.tag === 'negative')
    const privacyVideos = weekVideos.filter(v => v.privacyRelated)

    const suggestions: string[] = []

    if (highRiskVideos.length > 0) {
      suggestions.push(`【重点关注】本周共有 ${highRiskVideos.length} 条高风险内容，建议：`)
      highRiskVideos.slice(0, 3).forEach(v => {
        suggestions.push(`  · 《${v.title.slice(0, 25)}${v.title.length > 25 ? '...' : ''}》（${v.judgment?.tag === 'rumor' ? '疑似造谣' : '需删改沟通'}）`)
        suggestions.push(`    建议回应：核实信息真实性，必要时联系发布者删除或澄清，同步通报相关院系。`)
      })
    }

    if (negativeVideos.length > 0) {
      suggestions.push(`【情绪疏导】本周负面情绪内容 ${negativeVideos.length} 条，主要集中在：`)
      const negKeywords: Record<string, number> = {}
      negativeVideos.forEach(v => v.matchedKeywords.forEach(k => { negKeywords[k] = (negKeywords[k] || 0) + 1 }))
      const topNegKws = Object.entries(negKeywords).sort((a, b) => b[1] - a[1]).slice(0, 3)
      topNegKws.forEach(([kw]) => suggestions.push(`  · ${kw}相关问题：建议相关职能部门关注学生诉求，适时作出回应或改进。`))
    }

    if (privacyVideos.length > 0) {
      suggestions.push(`【隐私保护】本周检测到 ${privacyVideos.length} 条涉及学生隐私的内容：`)
      suggestions.push(`  · 建议提醒各院系加强宣传，引导学生发布视频时注意打码保护个人信息。`)
      suggestions.push(`  · 对泄露他人信息的内容，务必联系发布者及时删改。`)
    }

    const normalCount = weekVideos.filter(v => v.judgment?.tag === 'normal').length
    if (normalCount > 0) {
      suggestions.push(`【正向引导】本周普通讨论内容 ${normalCount} 条，传播氛围整体良好：`)
      suggestions.push(`  · 建议对积极正面的校园话题（如校园风景、社团活动等）可由官方账号适当互动转发。`)
    }

    suggestions.push(`【日常建议】`)
    suggestions.push(`  · 继续保持日巡检频率，对热度超过10w的视频重点跟踪。`)
    suggestions.push(`  · 每周一上午整理上周周报，报宣传部老师审阅后抄送相关院系。`)

    return suggestions.join('\n')
  }

  const generateSummary = () => {
    const total = weekVideos.length
    const pending = sentimentStats.find(s => s.tag === 'pending')?.count || 0
    const done = total - pending
    const highRisk = sentimentStats.filter(s => ['rumor', 'need_modify'].includes(s.tag)).reduce((s, t) => s + t.count, 0)
    const period = `${dateRange[0].format('YYYY年M月D日')} — ${dateRange[1].format('YYYY年M月D日')}`

    let summary = `本周（${period}）共巡检短视频 ${total} 条，已完成研判 ${done} 条（${total ? Math.round(done/total*100) : 0}%），待研判 ${pending} 条。\n\n`
    summary += `【整体传播情况】\n`
    summary += `  - 累计播放量：${formatNum(summaryStats.totalViews)} 次\n`
    summary += `  - 累计评论量：${formatNum(summaryStats.totalComments)} 条\n`
    summary += `  - 平均热度值：${summaryStats.avgHot}\n`
    summary += `  - 涉及隐私内容：${summaryStats.privacyCount} 条\n\n`

    summary += `【标签分布】\n`
    sentimentStats.forEach(s => {
      const trend = s.trend === 'up' ? '↑' : s.trend === 'down' ? '↓' : '→'
      summary += `  - ${s.label}：${s.count} 条（${s.percent}%） ${trend}\n`
    })
    summary += `\n【热议关键词 TOP 10】\n`
    topKeywords.slice(0, 10).forEach((kw, i) => {
      summary += `  ${i + 1}. ${kw.word}（出现 ${kw.count} 次）\n`
    })

    if (highRisk > 0) {
      summary += `\n【风险提示】\n`
      summary += `  本周有 ${highRisk} 条高风险内容（疑似造谣/需删改沟通），请老师重点审阅，详见下方视频列表。`
    } else {
      summary += `\n【整体评价】\n`
      summary += `  本周舆情整体平稳，未发现重大风险内容，传播氛围以正向讨论为主。`
    }

    return summary
  }

  const generateReport = () => {
    const period = `${dateRange[0].format('YYYY年MM月DD日')}—${dateRange[1].format('YYYY年MM月DD日')}`
    
    let text = `========================================\n`
    text += `${data.settings.schoolName || 'XX大学'}校园短视频舆情周报\n`
    text += `统计周期：${period}\n`
    text += `生成时间：${dayjs().format('YYYY年MM月DD日 HH:mm')}\n`
    text += `========================================\n\n`

    text += `【一、本周舆情概览】\n`
    text += `${'─'.repeat(40)}\n`
    text += generateSummary()
    text += `\n\n`

    text += `【二、热度 TOP 10 视频】\n`
    text += `${'─'.repeat(40)}\n\n`
    top10Videos.forEach((v, idx) => {
      const tagLabel = v.judgment
        ? JUDGMENT_TAGS.find(t => t.key === v.judgment?.tag)?.label
        : '待研判'
      const dispute = v.judgment?.disputePoints || '暂无备注'

      text += `TOP ${idx + 1}｜热度 ${Math.round(v.hotScore / 1000)}k\n`
      text += `  标题：${v.title}\n`
      text += `  平台：${v.platform} ｜ 作者：${v.author} ｜ 发布：${dayjs(v.publishTime).format('M月D日 HH:mm')}\n`
      text += `  数据：播放 ${formatNum(v.viewCount)}｜点赞 ${formatNum(v.likeCount)}｜评论 ${formatNum(v.commentCount)}｜转发 ${formatNum(v.shareCount)}\n`
      text += `  匹配关键词：${v.matchedKeywords.join('、')}\n`
      text += `  研判标签：${tagLabel}${v.privacyRelated ? ' 【隐私风险】' : ''}\n`
      text += `  争议点/备注：${dispute}\n`
      text += `\n`
    })

    text += `【三、情绪与标签分布】\n`
    text += `${'─'.repeat(40)}\n\n`
    sentimentStats.forEach(s => {
      const bar = '█'.repeat(Math.round(s.percent / 5))
      const trend = s.trend === 'up' ? '↑（较上周增加）' : s.trend === 'down' ? '↓（较上周减少）' : '→（与上周持平）'
      text += `  ${s.label.padEnd(6)}｜${bar.padEnd(20)} ${s.count.toString().padStart(3)}条（${s.percent.toString().padStart(3)}%）${trend}\n`
    })

    text += `\n【四、热议话题关键词】\n`
    text += `${'─'.repeat(40)}\n\n`
    topKeywords.slice(0, 15).forEach((kw, i) => {
      const bar = '·'.repeat(Math.min(kw.count, 20))
      text += `  ${(i + 1).toString().padStart(2)}. ${kw.word.padEnd(10)} ${bar}（${kw.count}次）\n`
    })

    text += `\n【五、建议回应口径与处理方案】\n`
    text += `${'─'.repeat(40)}\n\n`
    text += form.getFieldValue('suggestions') || generateDefaultSuggestions()
    text += `\n\n`

    text += `========================================\n`
    text += `学生助理签字：____________    老师审阅：____________\n`
    text += `报送：宣传部、相关院系负责人、校领导\n`
    text += `========================================\n`

    form.setFieldsValue({
      summary: generateSummary(),
      suggestions: generateDefaultSuggestions()
    })

    setReportText(text)
    setIsGenerated(true)
  }

  const handleExport = async () => {
    if (!reportText) {
      message.warning('请先生成周报')
      return
    }
    const fileName = `${data.settings.schoolName || '校园'}舆情周报_${dateRange[0].format('YYYYMMDD')}-${dateRange[1].format('YYYYMMDD')}.txt`
    const result = await exportReport(fileName, reportText)
    if (result.success) {
      message.success(`周报已导出：${result.filePath || '下载完成'}`)
      
      const newReports = [...data.reports, {
        id: uuidv4(),
        startDate: dateRange[0].toISOString(),
        endDate: dateRange[1].toISOString(),
        topVideos: top10Videos,
        sentimentSummary: form.getFieldValue('summary'),
        responseSuggestions: form.getFieldValue('suggestions'),
        generatedAt: dayjs().toISOString()
      }]
      const updated = await saveReports(newReports)
      setData(updated)
    }
  }

  const handleCopy = async () => {
    if (!reportText) return
    try {
      await navigator.clipboard.writeText(reportText)
      message.success('已复制到剪贴板')
    } catch {
      message.error('复制失败，请手动复制')
    }
  }

  const formatNum = (num: number) => {
    if (num >= 10000) return (num / 10000).toFixed(1) + '万'
    if (num >= 1000) return (num / 1000).toFixed(1) + 'k'
    return num.toString()
  }

  const videoColumns = [
    {
      title: '排名',
      dataIndex: 'rank',
      width: 60,
      render: (_: any, __: any, idx: number) => (
        <span style={{
          fontWeight: 600,
          color: idx < 3 ? '#f5222d' : idx < 6 ? '#fa8c16' : '#1890ff',
          fontSize: idx < 3 ? 16 : 14
        }}>
          {idx === 0 && '🏆 '}{idx === 1 && '🥈 '}{idx === 2 && '🥉 '}{idx + 1}
        </span>
      )
    },
    {
      title: '视频标题',
      dataIndex: 'title',
      ellipsis: true,
      render: (t: string, r: VideoItem) => (
        <Tooltip title={t}>
          <div>
            <div style={{ maxWidth: 320, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {t}
            </div>
            <div style={{ marginTop: 4 }}>
              <Tag color={platformColor(r.platform)} style={{ fontSize: 11 }}>{r.platform}</Tag>
              <span style={{ fontSize: 12, color: '#999' }}>{dayjs(r.publishTime).format('MM-DD HH:mm')}</span>
              {r.privacyRelated && <Tag color="orange" style={{ fontSize: 11, marginLeft: 4 }}>隐私风险</Tag>}
            </div>
          </div>
        </Tooltip>
      )
    },
    {
      title: '热度',
      dataIndex: 'hotScore',
      width: 100,
      render: (s: number) => (
        <span style={{ color: '#fa541c', fontWeight: 600 }}>
          <FireOutlined /> {Math.round(s / 1000)}k
        </span>
      )
    },
    {
      title: '数据统计',
      width: 200,
      render: (_: any, r: VideoItem) => (
        <div style={{ fontSize: 12, lineHeight: 1.8 }}>
          <div>👁️ {formatNum(r.viewCount)}  👍 {formatNum(r.likeCount)}</div>
          <div>💬 {formatNum(r.commentCount)}  🔄 {formatNum(r.shareCount)}</div>
        </div>
      )
    },
    {
      title: '研判标签',
      dataIndex: 'judgment',
      width: 120,
      render: (j: VideoItem['judgment']) => {
        if (!j) return <Tag color="warning"><span style={{ fontSize: 11 }}>待研判</span></Tag>
        const info = JUDGMENT_TAGS.find(t => t.key === j.tag)
        return <Tag color={info?.color}><span style={{ fontSize: 11 }}>{info?.label}</span></Tag>
      }
    },
    {
      title: '争议点摘要',
      dataIndex: 'judgment',
      render: (j: VideoItem['judgment']) => j?.disputePoints ? (
        <div style={{ fontSize: 12, color: '#666', maxWidth: 200 }}>
          <CommentOutlined /> {j.disputePoints.slice(0, 40)}{j.disputePoints.length > 40 ? '...' : ''}
        </div>
      ) : <span style={{ color: '#ccc', fontSize: 12 }}>—</span>
    }
  ]

  const platformColor = (p: string) => {
    const m: Record<string, string> = { '抖音': 'magenta', '快手': 'volcano', 'B站': 'cyan', '小红书': 'red', '视频号': 'green' }
    return m[p] || 'default'
  }

  return (
    <div>
      <div className="page-title">周报导出</div>
      <p className="page-desc">
        汇总本周热度最高的十条视频、情绪分布变化和建议回应口径，生成可编辑的周报文本，方便老师修改后报送相关领导。
      </p>

      <Card style={{ marginBottom: 16 }} title={<span><CalendarOutlined /> 选择统计周期</span>}>
        <Space size="large" align="center" wrap>
          <Space>
            <span style={{ color: '#666' }}>时间范围：</span>
            <RangePicker
              value={dateRange as any}
              onChange={vals => {
                setDateRange(vals as [Dayjs, Dayjs])
                setIsGenerated(false)
              }}
              allowClear={false}
            />
          </Space>
          <Space>
            <Button onClick={() => {
              const start = dayjs().startOf('week')
              const end = dayjs().endOf('week')
              setDateRange([start, end])
              setIsGenerated(false)
            }}>本周</Button>
            <Button onClick={() => {
              const start = dayjs().subtract(1, 'week').startOf('week')
              const end = dayjs().subtract(1, 'week').endOf('week')
              setDateRange([start, end])
              setIsGenerated(false)
            }}>上周</Button>
            <Button onClick={() => {
              const start = dayjs().startOf('month')
              const end = dayjs().endOf('month')
              setDateRange([start, end])
              setIsGenerated(false)
            }}>本月</Button>
          </Space>
          <Space>
            <Button type="primary" icon={<ReloadOutlined />} onClick={generateReport} size="large">
              {isGenerated ? '重新生成周报' : '生成周报'}
            </Button>
          </Space>
          <div style={{ color: '#666' }}>
            共 <span style={{ fontWeight: 600, color: '#1677ff' }}>{weekVideos.length}</span> 条视频纳入统计
          </div>
        </Space>
      </Card>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6}>
          <Card>
            <Statistic title="累计播放量" value={formatNum(summaryStats.totalViews)} prefix={<FileTextOutlined />} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card>
            <Statistic title="累计评论量" value={formatNum(summaryStats.totalComments)} prefix={<CommentOutlined />} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card>
            <Statistic title="隐私风险数" value={summaryStats.privacyCount} prefix={<WarningOutlined />} valueStyle={{ color: '#fa541c' }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card>
            <Statistic
              title="研判完成率"
              value={summaryStats.judgeProgress}
              suffix="%"
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: summaryStats.judgeProgress >= 80 ? '#52c41a' : '#faad14' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} lg={14}>
          <Card title={<span><TagsOutlined /> 研判标签分布</span>}>
            <Space direction="vertical" size={12} style={{ width: '100%' }}>
              {sentimentStats.map(s => (
                <div key={s.tag}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <Space>
                      <Tag color={s.color} style={{ margin: 0 }}>{s.label}</Tag>
                      <span style={{ fontSize: 12, color: '#666' }}>{s.count} 条</span>
                      {s.trend === 'up' && <Tag color="red" style={{ fontSize: 11, padding: 0 }}>↑ 偏高</Tag>}
                    </Space>
                    <span style={{ fontSize: 12, color: '#999' }}>{s.percent}%</span>
                  </div>
                  <Progress percent={s.percent} showInfo={false} strokeColor={s.color} size="small" />
                </div>
              ))}
            </Space>
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card title={<span><FireOutlined /> 热议关键词 TOP 15</span>}>
            <div style={{ lineHeight: 2.4 }}>
              {topKeywords.map((kw, i) => {
                const max = topKeywords[0]?.count || 1
                const ratio = kw.count / max
                const colors = [
                  '#fff1f0', '#fff2e8', '#fff7e6', '#fcffe6', '#f6ffed',
                  '#e6fffb', '#e6f7ff', '#f0f5ff', '#f9f0ff', '#fff0f6'
                ]
                return (
                  <Tag
                    key={kw.word}
                    style={{
                      background: colors[i % colors.length],
                      border: 'none',
                      fontSize: 12 + Math.floor(ratio * 4),
                      padding: '4px 12px',
                      fontWeight: ratio > 0.5 ? 600 : 400,
                      margin: 4
                    }}
                  >
                    {i < 3 && <span style={{ marginRight: 4 }}>{i === 0 ? '🔥' : i === 1 ? '✨' : '⭐'}</span>}
                    {kw.word}
                    <span style={{ fontSize: 10, opacity: 0.6, marginLeft: 4 }}>({kw.count})</span>
                  </Tag>
                )
              })}
              {topKeywords.length === 0 && (
                <span style={{ color: '#999' }}>暂无数据</span>
              )}
            </div>
          </Card>
        </Col>
      </Row>

      <Card
        style={{ marginBottom: 16 }}
        title={
          <Space>
            <span><RiseOutlined /> 本周热度 TOP 10 视频</span>
            <Tag color="red">TOP 10</Tag>
          </Space>
        }
        extra={
          <span style={{ color: '#999', fontSize: 12 }}>按热度值从高到低排序</span>
        }
      >
        <Table
          dataSource={top10Videos}
          columns={videoColumns}
          pagination={false}
          rowKey="id"
          size="middle"
          locale={{ emptyText: '当前周期内没有视频数据' }}
        />
      </Card>

      <Form form={form} layout="vertical">
        <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
          <Col xs={24} lg={12}>
            <Card
              title={<span><ExclamationCircleOutlined style={{ color: '#faad14' }} /> 本周舆情概览（可编辑）</span>}
              extra={
                <Button size="small" icon={<ReloadOutlined />} onClick={() => form.setFieldValue('summary', generateSummary())}>
                  重置
                </Button>
              }
            >
              <Form.Item name="summary" noStyle initialValue={generateSummary()}>
                <TextArea
                  rows={14}
                  placeholder="点击上方「生成周报」按钮自动填充，可在此基础上手动修改..."
                  style={{ fontFamily: 'Consolas, monospace', fontSize: 13, lineHeight: 1.8 }}
                />
              </Form.Item>
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card
              title={<span><RiseOutlined style={{ color: '#52c41a' }} /> 建议回应口径（可编辑）</span>}
              extra={
                <Button size="small" icon={<ReloadOutlined />} onClick={() => form.setFieldValue('suggestions', generateDefaultSuggestions())}>
                  重置
                </Button>
              }
            >
              <Form.Item name="suggestions" noStyle initialValue={generateDefaultSuggestions()}>
                <TextArea
                  rows={14}
                  placeholder="请输入针对本周舆情的建议回应口径和处理方案，老师可据此修改后报送..."
                  style={{ fontFamily: 'Consolas, monospace', fontSize: 13, lineHeight: 1.8 }}
                />
              </Form.Item>
            </Card>
          </Col>
        </Row>
      </Form>

      <Card
        title={
          <Space>
            <span><FileTextOutlined /> 周报全文预览</span>
            {isGenerated && <Tag color="success">已生成</Tag>}
          </Space>
        }
        extra={
          <Space>
            <Button icon={<CopyOutlined />} onClick={handleCopy} disabled={!isGenerated}>
              复制全文
            </Button>
            <Popconfirm
              title="确认导出周报？"
              description="导出为 .txt 文本文件，方便直接用 Word 打开编辑"
              onConfirm={handleExport}
              okText="确认导出"
              cancelText="取消"
              disabled={!isGenerated}
            >
              <Button type="primary" icon={<DownloadOutlined />} size="large" disabled={!isGenerated}>
                导出周报文件
              </Button>
            </Popconfirm>
          </Space>
        }
      >
        {isGenerated ? (
          <pre style={{
            whiteSpace: 'pre-wrap',
            background: '#fafafa',
            border: '1px solid #e8e8e8',
            borderRadius: 8,
            padding: 20,
            fontSize: 13,
            lineHeight: 1.8,
            fontFamily: 'Consolas, "Courier New", monospace',
            color: '#262626',
            maxHeight: 600,
            overflow: 'auto',
            margin: 0
          }}>
            {reportText}
          </pre>
        ) : (
          <Alert
            message="请先点击「生成周报」"
            description="系统将根据本周巡检数据自动汇总生成舆情周报，包含热度排行、情绪分布、风险提示和建议口径，您可在上方文本框中编辑后再导出。"
            type="info"
            showIcon
            icon={<FileTextOutlined />}
          />
        )}
      </Card>
    </div>
  )
}

export default WeeklyReport
