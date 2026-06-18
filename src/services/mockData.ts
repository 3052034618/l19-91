import { v4 as uuidv4 } from 'uuid'
import dayjs from 'dayjs'
import { AppData, KeywordGroup, VideoItem, JudgmentTag } from '../types'

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function randomChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

const videoTitles = [
  '【震惊】XX大学食堂新出的网红套餐，排队两小时才吃到！',
  '图书馆占座大战一触即发！实拍现场情况',
  '校运会惊现百米飞人，这速度直接破纪录',
  '新生必看！学姐带你逛遍整个校园',
  '我们学院的迎新晚会太会整活了',
  '吐槽一下宿舍的空调问题，已经热得睡不着了',
  '百团大战现场实录，社团招新堪比选秀',
  '传说中的樱花大道，今年的樱花开得真美',
  '关于选课系统崩溃那件事，大家怎么看？',
  '期末周实录，图书馆24小时满座',
  '食堂阿姨手抖事件后续，学校回应来了',
  '校园偶遇明星拍综艺，现场围满了人',
  '我眼中的XX大学：四年时光，青春不悔',
  '吐槽：外卖不让进校门真的太不方便了',
  '实验室24小时开放，考研人冲鸭！',
  '学校的流浪猫也太可爱了吧，合集来啦',
  '关于奖学金评定的一些个人看法',
  '毕业季vlog：最后再走一次老校门',
  '校园音乐节现场，气氛燃爆了',
  '辅导员凌晨两点还在回消息，致敬'
]

const authors = [
  '校园小达人',
  'XX大学日常',
  '学生记者团',
  '匿名投稿君',
  '校园观察家',
  '新生互助小组',
  '毕业生回忆录',
  '校园美食家',
  '学霸养成记',
  '校园八卦站'
]

const platforms = ['抖音', '快手', 'B站', '小红书', '视频号']

const commentWordsPool = [
  '太真实了', '同感', '哈哈哈', '支持', '顶上去', '离谱',
  '绝了', '破防了', '泪目', 'yyds', '蹲后续', '有一说一',
  '我也遇到过', '求真相', '太卷了', 'emo了', '燃起来了',
  '无语', '爱了', '羡慕了', '打卡', '收藏', '转发了',
  '学校管管', '建议举报', '青春啊', '毕业快乐', '迎新氛围'
]

const matchedKeywordsPool = [
  '食堂', '图书馆', '校运会', '迎新晚会', '百团大战',
  '樱花大道', '选课系统', '宿舍', '老校门', '奖学金',
  '音乐节', '考研', '毕业季', '辅导员', '外卖',
  '流浪猫', '实验室', '网红套餐', '占座', '空调'
]

function generateCommentHotWords(): { word: string; count: number }[] {
  const count = randomInt(5, 10)
  const selected: { word: string; count: number }[] = []
  const used = new Set<string>()
  
  while (selected.length < count) {
    const word = randomChoice(commentWordsPool)
    if (!used.has(word)) {
      used.add(word)
      selected.push({ word, count: randomInt(10, 500) })
    }
  }
  
  return selected.sort((a, b) => b.count - a.count)
}

function generateMatchedKeywords(): string[] {
  const count = randomInt(1, 4)
  const selected: string[] = []
  const used = new Set<string>()
  
  while (selected.length < count) {
    const kw = randomChoice(matchedKeywordsPool)
    if (!used.has(kw)) {
      used.add(kw)
      selected.push(kw)
    }
  }
  
  return selected
}

const coverColors = [
  ['#667eea', '#764ba2'],
  ['#f093fb', '#f5576c'],
  ['#4facfe', '#00f2fe'],
  ['#43e97b', '#38f9d7'],
  ['#fa709a', '#fee140'],
  ['#30cfd0', '#330867'],
  ['#a8edea', '#fed6e3'],
  ['#ff9a9e', '#fecfef'],
  ['#ffecd2', '#fcb69f'],
  ['#a1c4fd', '#c2e9fb']
]

function generateCoverUrl(seed: number): string {
  const color = coverColors[seed % coverColors.length]
  return `linear-gradient(135deg, ${color[0]} 0%, ${color[1]} 100%)`
}

const tags: JudgmentTag[] = ['normal', 'misunderstand', 'negative', 'need_modify', 'rumor']
const operators = ['张同学', '李同学', '王同学', '赵同学', '刘同学']

const disputePoints = [
  '主要争议集中在食堂定价是否合理，部分同学认为涨幅过大',
  '有评论指出视频内容存在夸大，实际情况没那么夸张',
  '评论区两极分化，有人支持有人反对，需要关注后续走向',
  '涉及具体学生个人信息，虽已打码但仍有被识别风险',
  '暂无明显争议点，整体氛围积极正面',
  '有传言称该事件已被校方介入，真实性待核实',
  '多位校友在评论区分享类似经历，话题持续发酵中'
]

export function generateMockData(): AppData {
  const keywordGroups: KeywordGroup[] = [
    {
      id: uuidv4(),
      name: '学校名称',
      category: 'school',
      keywords: ['XX大学', '学校', '我校', '本校'],
      createdAt: dayjs().toISOString(),
      updatedAt: dayjs().toISOString()
    },
    {
      id: uuidv4(),
      name: '主要学院',
      category: 'college',
      keywords: ['新闻学院', '计算机学院', '经管学院', '文学院', '外语学院'],
      createdAt: dayjs().toISOString(),
      updatedAt: dayjs().toISOString()
    },
    {
      id: uuidv4(),
      name: '近期活动',
      category: 'activity',
      keywords: ['百团大战', '迎新晚会', '校运会', '校园音乐节', '期末周'],
      createdAt: dayjs().toISOString(),
      updatedAt: dayjs().toISOString()
    },
    {
      id: uuidv4(),
      name: '热门地标',
      category: 'landmark',
      keywords: ['图书馆', '樱花大道', '老校门', '一食堂', '体育馆'],
      createdAt: dayjs().toISOString(),
      updatedAt: dayjs().toISOString()
    },
    {
      id: uuidv4(),
      name: '学生黑话',
      category: 'slang',
      keywords: ['卷', '破防', 'emo', 'yyds', '社死', '躺平', '摆烂'],
      createdAt: dayjs().toISOString(),
      updatedAt: dayjs().toISOString()
    }
  ]

  const today = dayjs()
  const videos: VideoItem[] = []

  for (let i = 0; i < 24; i++) {
    const daysAgo = randomInt(0, 7)
    const viewCount = randomInt(1000, 500000)
    const likeCount = Math.floor(viewCount * (Math.random() * 0.05 + 0.02))
    const commentCount = Math.floor(viewCount * (Math.random() * 0.01 + 0.002))
    const shareCount = Math.floor(viewCount * (Math.random() * 0.005 + 0.001))
    const hotScore = Math.floor(viewCount * 0.1 + likeCount * 2 + commentCount * 5 + shareCount * 10)
    
    const hasJudgment = Math.random() > 0.4
    const privacyRelated = Math.random() > 0.75

    videos.push({
      id: uuidv4(),
      title: videoTitles[i % videoTitles.length],
      coverUrl: generateCoverUrl(i),
      author: randomChoice(authors),
      platform: randomChoice(platforms),
      publishTime: today.subtract(daysAgo, 'day').subtract(randomInt(1, 24), 'hour').toISOString(),
      viewCount,
      likeCount,
      commentCount,
      shareCount,
      hotScore,
      matchedKeywords: generateMatchedKeywords(),
      commentHotWords: generateCommentHotWords(),
      privacyRelated,
      privacyNote: privacyRelated ? '视频中出现未打码的学生面部和宿舍号' : undefined,
      judgment: hasJudgment ? {
        tag: randomChoice(tags),
        disputePoints: randomChoice(disputePoints),
        operator: randomChoice(operators),
        operatedAt: today.subtract(daysAgo, 'day').add(randomInt(1, 12), 'hour').toISOString()
      } : undefined,
      taskDate: today.subtract(daysAgo, 'day').format('YYYY-MM-DD'),
      createdAt: today.subtract(daysAgo, 'day').toISOString()
    })
  }

  videos.sort((a, b) => b.hotScore - a.hotScore)

  return {
    keywordGroups,
    videos,
    reports: [],
    settings: {
      schoolName: '示例大学',
      lastUpdated: new Date().toISOString()
    }
  }
}
