import React, { useState } from 'react'
import {
  Card,
  Button,
  Input,
  Tag,
  Space,
  Form,
  Modal,
  message,
  Row,
  Col,
  InputNumber,
  Divider,
  Popconfirm
} from 'antd'
import {
  PlusOutlined,
  DeleteOutlined,
  EditOutlined,
  SaveOutlined,
  SchoolOutlined,
  BookOutlined,
  CalendarOutlined,
  EnvironmentOutlined,
  MessageOutlined,
  TagsOutlined
} from '@ant-design/icons'
import { v4 as uuidv4 } from 'uuid'
import dayjs from 'dayjs'
import { useAppContext } from '../App'
import { KEYWORD_CATEGORIES, KeywordGroup } from '../types'
import { saveKeywordGroups } from '../services/storage'

const categoryIcons: Record<string, React.ReactNode> = {
  school: <SchoolOutlined />,
  college: <BookOutlined />,
  activity: <CalendarOutlined />,
  landmark: <EnvironmentOutlined />,
  slang: <MessageOutlined />
}

const KeywordTask: React.FC = () => {
  const { data, setData } = useAppContext()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValues, setEditValues] = useState<{ name: string; keywords: string[] }>({ name: '', keywords: [] })
  const [newKeyword, setNewKeyword] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  const [addingCategory, setAddingCategory] = useState<KeywordGroup['category']>('school')
  const [addForm] = Form.useForm()
  const [schoolName, setSchoolName] = useState(data?.settings.schoolName || '')

  if (!data) return null

  const groupsByCategory = KEYWORD_CATEGORIES.reduce((acc, cat) => {
    acc[cat.key] = data.keywordGroups.filter(g => g.category === cat.key)
    return acc
  }, {} as Record<string, KeywordGroup[]>)

  const handleEdit = (group: KeywordGroup) => {
    setEditingId(group.id)
    setEditValues({ name: group.name, keywords: [...group.keywords] })
    setNewKeyword('')
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    setEditValues({ name: '', keywords: [] })
  }

  const handleSaveEdit = async () => {
    if (!editingId || !editValues.name.trim()) {
      message.warning('请输入分组名称')
      return
    }
    const newGroups = data.keywordGroups.map(g => {
      if (g.id === editingId) {
        return { ...g, name: editValues.name, keywords: editValues.keywords, updatedAt: dayjs().toISOString() }
      }
      return g
    })
    const result = await saveKeywordGroups(newGroups)
    setData(result)
    setEditingId(null)
    message.success('保存成功')
  }

  const handleAddKeyword = () => {
    if (!newKeyword.trim()) return
    if (editValues.keywords.includes(newKeyword.trim())) {
      message.warning('该关键词已存在')
      return
    }
    setEditValues(prev => ({ ...prev, keywords: [...prev.keywords, newKeyword.trim()] }))
    setNewKeyword('')
  }

  const handleRemoveKeyword = (kw: string) => {
    setEditValues(prev => ({ ...prev, keywords: prev.keywords.filter(k => k !== kw) }))
  }

  const handleDeleteGroup = async (id: string) => {
    const newGroups = data.keywordGroups.filter(g => g.id !== id)
    const result = await saveKeywordGroups(newGroups)
    setData(result)
    message.success('删除成功')
  }

  const handleAddGroup = async (values: { groupName: string; keywords: string }) => {
    const keywordList = values.keywords
      .split(/[,，、\s]+/)
      .map(k => k.trim())
      .filter(k => k)

    const newGroup: KeywordGroup = {
      id: uuidv4(),
      name: values.groupName,
      category: addingCategory,
      keywords: keywordList,
      createdAt: dayjs().toISOString(),
      updatedAt: dayjs().toISOString()
    }
    const newGroups = [...data.keywordGroups, newGroup]
    const result = await saveKeywordGroups(newGroups)
    setData(result)
    setIsAdding(false)
    addForm.resetFields()
    message.success('添加成功')
  }

  const handleSaveSchoolName = async () => {
    const newData = { ...data, settings: { ...data.settings, schoolName: schoolName.trim() } }
    await saveData(newData)
    setData(newData)
    message.success('学校名称已更新')
  }

  const getCategoryStats = (category: string) => {
    const groups = groupsByCategory[category] || []
    const totalKeywords = groups.reduce((sum, g) => sum + g.keywords.length, 0)
    return { groups: groups.length, keywords: totalKeywords }
  }

  return (
    <div>
      <div className="page-title">关键词任务管理</div>
      <p className="page-desc">设置学校相关的关键词库，系统将根据这些关键词匹配相关短视频。老师可随时增删调整。</p>

      <Card style={{ marginBottom: 24 }} title={<span><SchoolOutlined style={{ marginRight: 8 }} />学校基础设置</span>}>
        <Space size="large" align="center">
          <Form layout="inline">
            <Form.Item label="学校名称" required>
              <Input
                value={schoolName}
                onChange={e => setSchoolName(e.target.value)}
                placeholder="请输入学校名称"
                style={{ width: 260 }}
              />
            </Form.Item>
            <Form.Item>
              <Button type="primary" icon={<SaveOutlined />} onClick={handleSaveSchoolName}>
                保存设置
              </Button>
            </Form.Item>
          </Form>
          <Divider type="vertical" />
          <div style={{ color: '#666' }}>
            已配置 <Tag color="blue">{data.keywordGroups.length}</Tag> 个关键词分组，
            共 <Tag color="green">{data.keywordGroups.reduce((s, g) => s + g.keywords.length, 0)}</Tag> 个关键词
          </div>
        </Space>
      </Card>

      <Row gutter={[16, 16]}>
        {KEYWORD_CATEGORIES.map(cat => {
          const stats = getCategoryStats(cat.key)
          return (
            <Col xs={24} lg={12} key={cat.key}>
              <Card
                title={
                  <Space>
                    <span style={{ fontSize: 20 }}>{cat.icon}</span>
                    <span style={{ fontSize: 16, fontWeight: 600 }}>{cat.label}</span>
                    <Tag color="blue">{stats.groups}组</Tag>
                    <Tag color="green">{stats.keywords}词</Tag>
                  </Space>
                }
                extra={
                  <Button
                    type="primary"
                    size="small"
                    icon={<PlusOutlined />}
                    onClick={() => {
                      setAddingCategory(cat.key as KeywordGroup['category'])
                      setIsAdding(true)
                    }}
                  >
                    新增分组
                  </Button>
                }
                style={{ height: '100%' }}
              >
                {groupsByCategory[cat.key]?.length === 0 ? (
                  <div style={{ textAlign: 'center', color: '#999', padding: '24px 0' }}>
                    <TagsOutlined style={{ fontSize: 36, marginBottom: 12 }} />
                    <div>暂无关键词分组，点击右上角添加</div>
                  </div>
                ) : (
                  <Space direction="vertical" size={12} style={{ width: '100%' }}>
                    {groupsByCategory[cat.key]?.map(group => (
                      <Card
                        key={group.id}
                        size="small"
                        type="inner"
                        style={{ background: editingId === group.id ? '#e6f4ff' : undefined }}
                        title={
                          editingId === group.id ? (
                            <Input
                              size="small"
                              value={editValues.name}
                              onChange={e => setEditValues(prev => ({ ...prev, name: e.target.value }))}
                              style={{ maxWidth: 200 }}
                            />
                          ) : (
                            <Space>
                              <span style={{ fontWeight: 500 }}>{group.name}</span>
                              <Tag color="geekblue">{group.keywords.length}个</Tag>
                            </Space>
                          )
                        }
                        extra={
                          <Space size={4}>
                            {editingId === group.id ? (
                              <>
                                <Button size="small" type="primary" onClick={handleSaveEdit}>保存</Button>
                                <Button size="small" onClick={handleCancelEdit}>取消</Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  size="small"
                                  type="text"
                                  icon={<EditOutlined />}
                                  onClick={() => handleEdit(group)}
                                />
                                <Popconfirm title="确定删除该分组？" onConfirm={() => handleDeleteGroup(group.id)}>
                                  <Button size="small" type="text" danger icon={<DeleteOutlined />} />
                                </Popconfirm>
                              </>
                            )}
                          </Space>
                        }
                      >
                        {editingId === group.id ? (
                          <Space direction="vertical" size={8} style={{ width: '100%' }}>
                            <Space wrap>
                              {editValues.keywords.map(kw => (
                                <Tag
                                  key={kw}
                                  closable
                                  onClose={() => handleRemoveKeyword(kw)}
                                  color="blue"
                                  style={{ padding: '4px 8px' }}
                                >
                                  {kw}
                                </Tag>
                              ))}
                              {editValues.keywords.length === 0 && (
                                <span style={{ color: '#999', fontSize: 12 }}>暂无关键词</span>
                              )}
                            </Space>
                            <Space>
                              <Input
                                size="small"
                                placeholder="输入关键词后回车或点击添加"
                                value={newKeyword}
                                onChange={e => setNewKeyword(e.target.value)}
                                onPressEnter={handleAddKeyword}
                                style={{ width: 220 }}
                              />
                              <Button size="small" icon={<PlusOutlined />} onClick={handleAddKeyword}>
                                添加
                              </Button>
                            </Space>
                          </Space>
                        ) : (
                          <Space wrap>
                            {group.keywords.map(kw => (
                              <Tag key={kw} color="blue" style={{ padding: '4px 10px' }}>
                                {kw}
                              </Tag>
                            ))}
                          </Space>
                        )}
                      </Card>
                    ))}
                  </Space>
                )}
              </Card>
            </Col>
          )
        })}
      </Row>

      <Modal
        title={
          <Space>
            <span style={{ fontSize: 18 }}>{categoryIcons[addingCategory]}</span>
            <span>新增{KEYWORD_CATEGORIES.find(c => c.key === addingCategory)?.label}分组</span>
          </Space>
        }
        open={isAdding}
        onCancel={() => setIsAdding(false)}
        footer={null}
        destroyOnClose
      >
        <Form
          form={addForm}
          layout="vertical"
          onFinish={handleAddGroup}
          initialValues={{ keywords: '' }}
        >
          <Form.Item
            label="分组名称"
            name="groupName"
            rules={[{ required: true, message: '请输入分组名称' }]}
          >
            <Input placeholder={`如：${KEYWORD_CATEGORIES.find(c => c.key === addingCategory)?.placeholder}`} />
          </Form.Item>
          <Form.Item
            label="关键词列表"
            name="keywords"
            extra="多个关键词用逗号、顿号或空格分隔"
            rules={[{ required: true, message: '请输入至少一个关键词' }]}
          >
            <Input.TextArea
              rows={4}
              placeholder={KEYWORD_CATEGORIES.find(c => c.key === addingCategory)?.placeholder}
            />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setIsAdding(false)}>取消</Button>
              <Button type="primary" htmlType="submit" icon={<PlusOutlined />}>
                确认添加
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default KeywordTask
