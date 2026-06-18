import React, { useState, useMemo } from 'react'
import {
  Card,
  Row,
  Col,
  Tag,
  Button,
  Space,
  Modal,
  Form,
  Radio,
  Input,
  Select,
  DatePicker,
  Badge,
  Tooltip,
  Statistic,
  Divider,
  Avatar,
  Empty,
  message
} from 'antd'
import {
  EyeOutlined,
  LikeOutlined,
  MessageOutlined,
  ShareAltOutlined,
  FireOutlined,
  EyeInvisibleOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  UserOutlined,
  CalendarOutlined,
  FilterOutlined,
  ClearOutlined,
  WarningOutlined,
  SafetyOutlined
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { useAppContext } from '../App'
import { VideoItem, JudgmentTag, JUDGMENT_TAGS } from '../types'
import { formatNumber, updateVideoJudgment } from '../services/storage'

const { RangePicker } = DatePicker
const { TextArea } = Input
const { Option } = Select

const platformColors: Record<string, string> = {
  '抖音': '#fe2c55',
  '快手': '#ff4906',
  'B站': '#00aeec',
  '小红书': '#ff2442',
  '视频号': '#07c160'
}

const VideoCards: React.FC = () => {
  const { data, setData } = useAppContext()
  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(null)
  const [detailVisible, setDetailVisible] = useState(false)
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'done'>('all')
  const [filterTag, setFilterTag] = useState<JudgmentTag | 'all'>('all')
  const [filterPrivacy, setFilterPrivacy] = useState<'all' | 'yes' | 'no'>('all')
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null)
  const [sortBy, setSortBy] = useState<'hot' | 'time'>('hot')
  const [judgmentForm] = Form.useForm()

  if (!data) return null

  const filteredVideos = useMemo(() => {
    let result = [...data.videos]

    if (dateRange) {
      const start = dateRange[0].startOf('day')
      const end = dateRange[1].endOf('day')
      result = result.filter(v => {
        const t = dayjs(v.publishTime)
        return t.isAfter(start) && t.isBefore(end)
      })
    }

    if (filterStatus === 'pending') {
      result = result.filter(v => !v.judgment)
    } else if (filterStatus === 'done') {
      result = result.filter(v => v.judgment)
    }

    if (filterTag !== 'all') {
      result = result.filter(v => v.judgment?.tag === filterTag)
    }

    if (filterPrivacy === 'yes') {
      result = result.filter(v => v.privacyRelated)
    } else if (filterPrivacy === 'no') {
      result = result.filter(v => !v.privacyRelated)
    }

    if (sortBy === 'hot') {
      result.sort((a, b) => b.hotScore - a.hotScore)
    } else {
      result.sort((a, b) => dayjs(b.publishTime).valueOf() - dayjs(a.publishTime).valueOf())
    }

    return result
  }, [data.videos, filterStatus, filterTag, filterPrivacy, dateRange, sortBy])

  const stats = useMemo(() => {
    const total = data.videos.length
    const pending = data.videos.filter(v => !v.judgment).length
    const done = total - pending
    const privacyIssues = data.videos.filter(v => v.privacyRelated).length
    const highRisk = data.videos.filter(v => 
      v.judgment?.tag === 'rumor' || v.judgment?.tag === 'need_modify'
    ).length
    return { total, pending, done, privacyIssues, highRisk }
  }, [data.videos])

  const openDetail = (video: VideoItem) => {
    setSelectedVideo(video)
    setDetailVisible(true)
    if (video.judgment) {
      judgmentForm.setFieldsValue({
        tag: video.judgment.tag,
        disputePoints: video.judgment.disputePoints
      })
    } else {
      judgmentForm.resetFields()
    }
  }

  const handleSaveJudgment = async (values: { tag: JudgmentTag; disputePoints: string }) => {
    if (!selectedVideo) return

    const judgment = {
      tag: values.tag,
      disputePoints: values.disputePoints,
      operator: '当前用户',
      operatedAt: dayjs().toISOString()
    }

    const result = await updateVideoJudgment(selectedVideo.id, judgment)
    setData(result)
    setSelectedVideo(result.videos.find(v => v.id === selectedVideo.id) || null)
    message.success('研判结果已保存')
  }

  const getTagInfo = (tag?: JudgmentTag) => {
    return JUDGMENT_TAGS.find(t => t.key === tag)
  }

  const renderStatsBar = () => (
    <Card style={{ marginBottom: 16 }}>
      <Row gutter={[16, 16]}>
        <Col xs={12} sm={6} md={4}>
          <Statistic title="今日任务总量" value={stats.total} prefix={<PlaySquareOutlined />} />
        </Col>
        <Col xs={12} sm={6} md={4}>
          <Statistic title="待研判" value={stats.pending} prefix={<ClockCircleOutlined />} valueStyle={{ color: '#faad14' }} />
        </Col>
        <Col xs={12} sm={6} md={4}>
          <Statistic title="已完成" value={stats.done} prefix={<CheckCircleOutlined />} valueStyle={{ color: '#52c41a' }} />
        </Col>
        <Col xs={12} sm={6} md={4}>
          <Statistic title="隐私风险" value={stats.privacyIssues} prefix={<WarningOutlined />} valueStyle={{ color: '#fa541c' }} />
        </Col>
        <Col xs={24} sm={24} md={8}>
          <Statistic title="高风险内容" value={stats.highRisk} prefix={<ExclamationCircleOutlined />} valueStyle={{ color: '#f5222d' }} />
        </Col>
      </Row>
    </Card>
  )

  const renderFilters = () => (
    <Card style={{ marginBottom: 16 }} size="small">
      <Space wrap size={[12, 12]}>
        <Space>
          <span style={{ color: '#666' }}><CalendarOutlined /> 发布时间：</span>
          <RangePicker
            value={dateRange as any}
            onChange={vals => setDateRange(vals as [dayjs.Dayjs, dayjs.Dayjs] | null)}
            allowClear
          />
        </Space>
        <Divider type="vertical" style={{ height: 28 }} />
        <Space>
          <span style={{ color: '#666' }}>研判状态：</span>
          <Select
            value={filterStatus}
            onChange={setFilterStatus}
            style={{ width: 120 }}
            size="small"
          >
            <Option value="all">全部</Option>
            <Option value="pending">待研判</Option>
            <Option value="done">已研判</Option>
          </Select>
        </Space>
        <Space>
          <span style={{ color: '#666' }}>研判标签：</span>
          <Select
            value={filterTag}
            onChange={val => setFilterTag(val as any)}
            style={{ width: 140 }}
            size="small"
            allowClear
            placeholder="全部标签"
          >
            {JUDGMENT_TAGS.map(t => (
              <Option key={t.key} value={t.key}>{t.label}</Option>
            ))}
          </Select>
        </Space>
        <Space>
          <span style={{ color: '#666' }}>隐私风险：</span>
          <Select
            value={filterPrivacy}
            onChange={setFilterPrivacy}
            style={{ width: 120 }}
            size="small"
          >
            <Option value="all">全部</Option>
            <Option value="yes">仅涉隐私</Option>
            <Option value="no">非隐私</Option>
          </Select>
        </Space>
        <Divider type="vertical" style={{ height: 28 }} />
        <Space>
          <span style={{ color: '#666' }}>排序：</span>
          <Select
            value={sortBy}
            onChange={val => setSortBy(val as any)}
            style={{ width: 120 }}
            size="small"
          >
            <Option value="hot">热度优先</Option>
            <Option value="time">最新发布</Option>
          </Select>
        </Space>
        <Button
          size="small"
          icon={<ClearOutlined />}
          onClick={() => {
            setFilterStatus('all')
            setFilterTag('all')
            setFilterPrivacy('all')
            setDateRange(null)
            setSortBy('hot')
          }}
        >
          重置筛选
        </Button>
      </Space>
    </Card>
  )

  const renderVideoCard = (video: VideoItem) => {
    const tagInfo = getTagInfo(video.judgment?.tag)
    const isHighHot = video.hotScore > 50000

    return (
      <Col xs={24} sm={12} lg={8} xl={6} key={video.id}>
        <Card
          className="video-card"
          hoverable
          onClick={() => openDetail(video)}
          style={{ marginBottom: 16, height: '100%' }}
          bodyStyle={{ padding: 0 }}
          cover={
            <div
              style={{
                background: video.coverUrl,
                height: 160,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                color: 'white',
                fontSize: 14,
                fontWeight: 500,
                textShadow: '0 1px 4px rgba(0,0,0,0.3)',
                padding: 16,
                textAlign: 'center'
              }}
            >
              <div style={{
                maxHeight: '100%',
                overflow: 'hidden',
                lineHeight: 1.5,
                display: '-webkit-box',
                WebkitLineClamp: 3,
                WebkitBoxOrient: 'vertical'
              }}>
                {video.title}
              </div>
              {isHighHot && (
                <span className="hot-badge" style={{ position: 'absolute', top: 12, left: 12 }}>
                  <FireOutlined /> 热度{Math.round(video.hotScore / 1000)}k
                </span>
              )}
              {video.privacyRelated && (
                <Tooltip title="可能涉及学生隐私，需重点关注">
                  <span className="privacy-badge" style={{ position: 'absolute', top: 12, right: 12 }}>
                    <WarningOutlined /> 隐私风险
                  </span>
                </Tooltip>
              )}
              <Tag
                color={platformColors[video.platform] || 'default'}
                style={{ position: 'absolute', bottom: 12, left: 12, margin: 0 }}
              >
                {video.platform}
              </Tag>
              <span style={{ position: 'absolute', bottom: 12, right: 12, fontSize: 12, opacity: 0.9 }}>
                {dayjs(video.publishTime).format('MM-DD HH:mm')}
              </span>
            </div>
          }
          actions={[
            <Tooltip title="播放量">
              <span><EyeOutlined /> {formatNumber(video.viewCount)}</span>
            </Tooltip>,
            <Tooltip title="点赞">
              <span><LikeOutlined /> {formatNumber(video.likeCount)}</span>
            </Tooltip>,
            <Tooltip title="评论">
              <span><MessageOutlined /> {formatNumber(video.commentCount)}</span>
            </Tooltip>,
            <Tooltip title="转发">
              <span><ShareAltOutlined /> {formatNumber(video.shareCount)}</span>
            </Tooltip>
          ]}
        >
          <div style={{ padding: '12px 16px' }}>
            <Space direction="vertical" size={8} style={{ width: '100%' }}>
              <Space size={8}>
                <Avatar size={20} icon={<UserOutlined />} style={{ width: 20, height: 20 }} />
                <span style={{ fontSize: 12, color: '#666' }}>{video.author}</span>
              </Space>
              
              <Space wrap size={[4, 4]}>
                {video.matchedKeywords.slice(0, 4).map(kw => (
                  <Tag key={kw} color="blue" style={{ fontSize: 11, padding: '0 6px' }}>
                    {kw}
                  </Tag>
                ))}
              </Space>

              <div>
                {video.judgment ? (
                  tagInfo && (
                    <Tag color={tagInfo.color} style={{ margin: 0, fontWeight: 500 }}>
                      <CheckCircleOutlined /> {tagInfo.label}
                    </Tag>
                  )
                ) : (
                  <Tag color="warning" style={{ margin: 0 }}>
                    <ClockCircleOutlined /> 待研判
                  </Tag>
                )}
              </div>
            </Space>
          </div>
        </Card>
      </Col>
    )
  }

  const renderDetailModal = () => {
    if (!selectedVideo) return null
    const tagInfo = getTagInfo(selectedVideo.judgment?.tag)

    return (
      <Modal
        title={null}
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        width={900}
        footer={null}
        destroyOnClose
        bodyStyle={{ padding: 0, maxHeight: '80vh', overflow: 'auto' }}
      >
        <Row gutter={0}>
          <Col span={12}>
            <div
              style={{
                background: selectedVideo.coverUrl,
                minHeight: 260,
                padding: 24,
                color: 'white',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}
            >
              <div>
                <Tag color={platformColors[selectedVideo.platform]} style={{ marginBottom: 12 }}>
                  {selectedVideo.platform}
                </Tag>
                {selectedVideo.privacyRelated && (
                  <Tag color="#fff7e6" style={{ marginLeft: 8, color: '#d46b08' }}>
                    <WarningOutlined /> 涉及隐私
                  </Tag>
                )}
                <h3 style={{ color: 'white', fontSize: 18, lineHeight: 1.5, textShadow: '0 1px 4px rgba(0,0,0,0.3)' }}>
                  {selectedVideo.title}
                </h3>
              </div>
              <div style={{ fontSize: 13, opacity: 0.95 }}>
                <Space split={<Divider type="vertical" style={{ borderColor: 'rgba(255,255,255,0.3)', margin: '0 8px' }} />}>
                  <span><UserOutlined /> {selectedVideo.author}</span>
                  <span>{dayjs(selectedVideo.publishTime).format('YYYY-MM-DD HH:mm')}</span>
                </Space>
              </div>
            </div>

            <div style={{ padding: '20px 24px' }}>
              <Row gutter={16}>
                <Col span={6}>
                  <Statistic
                    title={<span style={{ fontSize: 12 }}><EyeOutlined /> 播放量</span>}
                    value={formatNumber(selectedVideo.viewCount)}
                  />
                </Col>
                <Col span={6}>
                  <Statistic
                    title={<span style={{ fontSize: 12 }}><LikeOutlined /> 点赞</span>}
                    value={formatNumber(selectedVideo.likeCount)}
                    valueStyle={{ color: '#eb2f96' }}
                  />
                </Col>
                <Col span={6}>
                  <Statistic
                    title={<span style={{ fontSize: 12 }}><MessageOutlined /> 评论</span>}
                    value={formatNumber(selectedVideo.commentCount)}
                    valueStyle={{ color: '#1890ff' }}
                  />
                </Col>
                <Col span={6}>
                  <Statistic
                    title={<span style={{ fontSize: 12 }}><FireOutlined /> 热度值</span>}
                    value={Math.round(selectedVideo.hotScore / 1000)}
                    suffix="k"
                    valueStyle={{ color: '#fa541c' }}
                  />
                </Col>
              </Row>

              <Divider style={{ margin: '20px 0 12px' }} />

              <div style={{ marginBottom: 16 }}>
                <div style={{ color: '#666', marginBottom: 8, fontSize: 13, fontWeight: 500 }}>
                  <FilterOutlined /> 匹配关键词
                </div>
                <Space wrap>
                  {selectedVideo.matchedKeywords.map(kw => (
                    <Tag key={kw} color="blue">{kw}</Tag>
                  ))}
                </Space>
              </div>

              {selectedVideo.privacyRelated && (
                <div style={{ marginBottom: 16, background: '#fff7e6', padding: 12, borderRadius: 8, border: '1px solid #ffd591' }}>
                  <div style={{ color: '#d46b08', fontWeight: 500, marginBottom: 4 }}>
                    <SafetyOutlined /> 隐私风险提示
                  </div>
                  <div style={{ color: '#873800', fontSize: 13 }}>
                    {selectedVideo.privacyNote || '该视频可能涉及学生个人信息，请仔细核查并在必要时建议发布者做删改处理。'}
                  </div>
                </div>
              )}
            </div>
          </Col>

          <Col span={12} style={{ borderLeft: '1px solid #f0f0f0' }}>
            <div style={{ padding: '20px 24px' }}>
              <div style={{ marginBottom: 20 }}>
                <div style={{
                  color: '#666',
                  marginBottom: 10,
                  fontSize: 14,
                  fontWeight: 500,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <span><MessageOutlined /> 评论高频词（TOP {selectedVideo.commentHotWords.length}）</span>
                  <span style={{ fontSize: 12, color: '#999' }}>基于{formatNumber(selectedVideo.commentCount)}条评论分析</span>
                </div>
                <div style={{ lineHeight: 2.2 }}>
                  {selectedVideo.commentHotWords.map((cw, idx) => {
                    const maxCount = selectedVideo.commentHotWords[0].count
                    const ratio = cw.count / maxCount
                    let bgColor, textColor
                    if (ratio > 0.7) {
                      bgColor = '#fff1f0'
                      textColor = '#cf1322'
                    } else if (ratio > 0.4) {
                      bgColor = '#fff7e6'
                      textColor = '#d46b08'
                    } else {
                      bgColor = '#e6f7ff'
                      textColor = '#096dd9'
                    }
                    return (
                      <span
                        key={cw.word}
                        className="comment-word"
                        style={{
                          background: bgColor,
                          color: textColor,
                          fontSize: 12 + Math.floor(ratio * 6),
                          fontWeight: ratio > 0.5 ? 600 : 400
                        }}
                      >
                        {cw.word}
                        <span style={{ fontSize: 10, marginLeft: 4, opacity: 0.7 }}>
                          {cw.count}
                        </span>
                      </span>
                    )
                  })}
                </div>
              </div>

              <Divider style={{ margin: '16px 0' }} />

              <Form
                form={judgmentForm}
                layout="vertical"
                onFinish={handleSaveJudgment}
              >
                <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, color: '#262626' }}>
                  <CheckCircleOutlined style={{ color: '#1677ff' }} /> 人工研判
                </div>

                <Form.Item
                  label={<span style={{ fontWeight: 500 }}>选择研判标签</span>}
                  name="tag"
                  rules={[{ required: true, message: '请选择研判标签' }]}
                  style={{ marginBottom: 16 }}
                >
                  <Radio.Group style={{ width: '100%' }}>
                    <Space direction="vertical" size={8} style={{ width: '100%' }}>
                      {JUDGMENT_TAGS.map(tag => (
                        <Radio
                          key={tag.key}
                          value={tag.key}
                          style={{
                            display: 'block',
                            padding: '10px 12px',
                            border: '1px solid #e8e8e8',
                            borderRadius: 8,
                            marginRight: 0,
                            transition: 'all 0.2s'
                          }}
                          onMouseEnter={e => {
                            (e.currentTarget as HTMLElement).style.borderColor = tag.color
                          }}
                          onMouseLeave={e => {
                            (e.currentTarget as HTMLElement).style.borderColor = '#e8e8e8'
                          }}
                        >
                          <Space>
                            <Tag color={tag.color} style={{ margin: 0 }}>{tag.label}</Tag>
                            <span style={{ color: '#888', fontSize: 12 }}>{tag.description}</span>
                          </Space>
                        </Radio>
                      ))}
                    </Space>
                  </Radio.Group>
                </Form.Item>

                <Form.Item
                  label={<span style={{ fontWeight: 500 }}>主要争议点 / 备注说明</span>}
                  name="disputePoints"
                  rules={[{ required: true, message: '请填写主要争议点或备注说明' }]}
                >
                  <TextArea
                    rows={5}
                    maxLength={500}
                    showCount
                    placeholder="请描述视频中的主要争议点、传播风险、涉及人群等信息，供老师后续研判参考..."
                  />
                </Form.Item>

                {selectedVideo.judgment && (
                  <div style={{
                    background: '#f6ffed',
                    border: '1px solid #b7eb8f',
                    borderRadius: 8,
                    padding: 12,
                    marginBottom: 16,
                    fontSize: 12,
                    color: '#389e0d'
                  }}>
                    <div><CheckCircleOutlined /> 该视频已于 {dayjs(selectedVideo.judgment.operatedAt).format('YYYY-MM-DD HH:mm')} 完成研判</div>
                    <div style={{ marginTop: 4 }}>操作人：{selectedVideo.judgment.operator}</div>
                  </div>
                )}

                <Form.Item style={{ marginBottom: 0 }}>
                  <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
                    <Button onClick={() => setDetailVisible(false)}>关闭</Button>
                    <Button
                      type="primary"
                      htmlType="submit"
                      icon={selectedVideo.judgment ? <CheckCircleOutlined /> : <CheckCircleOutlined />}
                      size="large"
                    >
                      {selectedVideo.judgment ? '更新研判结果' : '提交研判'}
                    </Button>
                  </Space>
                </Form.Item>
              </Form>
            </div>
          </Col>
        </Row>
      </Modal>
    )
  }

  return (
    <div>
      <div className="page-title">视频卡片巡检</div>
      <p className="page-desc">
        学生助理按任务逐条查看视频，根据标题、评论高频词和隐私情况进行人工研判，选择合适标签并填写争议点。
      </p>

      {renderStatsBar()}
      {renderFilters()}

      {filteredVideos.length === 0 ? (
        <Card style={{ padding: '60px 0' }}>
          <Empty description="没有符合条件的视频" />
        </Card>
      ) : (
        <div>
          <div style={{ marginBottom: 12, color: '#666', fontSize: 13 }}>
            共找到 <span style={{ fontWeight: 600, color: '#1677ff' }}>{filteredVideos.length}</span> 条视频，
            按{sortBy === 'hot' ? '热度从高到低' : '发布时间从新到旧'}排序
          </div>
          <Row gutter={[16, 0]}>
            {filteredVideos.map(renderVideoCard)}
          </Row>
        </div>
      )}

      {renderDetailModal()}
    </div>
  )
}

export default VideoCards
