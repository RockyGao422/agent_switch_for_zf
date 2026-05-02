import type { Theme, TagTemplate } from '@/types';

export const THEME_KEYWORD_MAP: Record<Theme, string[]> = {
  coding: ['代码', '编程', 'bug', '程序', '算法', '前端', '后端', 'Python', 'Java', 'React', 'API', '数据库', '调试', '报错', '部署', 'git', 'github', '函数', '接口', '服务器', '测试', '开发', '框架', '编译', 'Vue', 'Node', 'CSS', 'HTML', 'SQL', 'typescript'],
  study: ['学习', '考试', '复习', '背诵', '记忆', '作业', '课程', '论文', '英语', '数学', '考研', '题目', '答案', '解释', '概念', '原理', '公式', '例题', '知识点', '笔记', '备考', '单词'],
  work: ['工作', '老板', '会议', 'PPT', '报告', '加班', 'KPI', '项目', '邮件', '周报', '述职', '方案', '计划', '需求', '排期', '汇报', '评审', '上线', '迭代', '复盘', '指标', '绩效'],
  writing: ['写', '文章', '文案', '小说', '诗歌', '翻译', '润色', '修改', '标点', '格式', '句子', '段落', '标题', '摘要', '稿子', '写作', '文笔', '读后感', '日记', '随笔'],
  life: ['做饭', '吃什么', '减肥', '健身', '养生', '购物', '穿搭', '护肤', '妆容', '收纳', '打扫', '菜谱', '食谱', '热量', '卡路里', '运动', '瑜伽', '化妆', '保养', '家居', '整理'],
  entertainment: ['游戏', '电影', '音乐', '综艺', '追剧', '动漫', '推荐', '好看', '明星', '歌曲', '歌手', '导演', '角色', '剧情', '结局', '番剧', '电竞', 'Steam', 'Switch', 'PS5'],
  relationship: ['恋爱', '分手', '吵架', '闺蜜', '朋友', '相亲', '表白', '暗恋', '前任', '对象', '男朋友', '女朋友', '老公', '老婆', '感情', '婚姻', '约会', '冷战', '复合'],
  creative: ['设计', '画画', '创意', '灵感', '配色', '排版', '海报', 'logo', '插画', '手绘', '摄影', '构图', '滤镜', '调色', '字体', '素材', '风格', '审美'],
  philosophy: ['人生', '意义', '为什么', '宇宙', '哲学', '存在', '命运', '灵魂', '信仰', '真理', '因果', '轮回', '思考', '反思', '价值', '目的', '自由', '选择'],
  finance: ['股票', '理财', '基金', '投资', '买房', '贷款', '保险', '省钱', '工资', '收入', '存款', '利息', '房价', '车贷', '公积金', 'A股', '港股', '美股', '比特币', '区块链'],
  health: ['生病', '症状', '吃药', '医院', '失眠', '焦虑', '头疼', '锻炼', '体检', '血压', '血糖', '中医', '按摩', '针灸', '心理', '抑郁', '疲劳', '颈椎', '腰椎'],
};

export const TAG_TEMPLATES: Record<Theme, TagTemplate[]> = {
  coding: [
    { tagName: '赛博猫猫', explanation: '在代码丛林里上蹿下跳，今天又用Ctrl+C/V弹奏了一曲动人的乐章~', minScore: 1 },
    { tagName: '键盘钢琴师', explanation: '手指在键盘上起舞，虽然弹出来的不一定是音乐，但绝对是一串串bug（开玩笑的~）', minScore: 3 },
    { tagName: 'AI训犬师', explanation: '今天疯狂给AI投喂问题，像在训练一只电子小狗，坐等AI摇尾巴给出答案~', minScore: 5 },
    { tagName: '赛博吟游诗人', explanation: '不是在写代码，是在用代码写诗。可惜这诗只有编译器能懂。', minScore: 7 },
    { tagName: 'bug赏金猎人', explanation: '不是在找bug，就是bug在找你。今天又是和bug斗智斗勇的一天！', minScore: 1 },
    { tagName: '终端诗人', explanation: '打开终端就像打开了一本无字天书，你在书写的是只有机器能懂的情诗。', minScore: 4 },
    { tagName: '代码造梦师', explanation: '今天你用代码编织了一个梦，虽然暂时只有console.log看得见。', minScore: 6 },
  ],
  study: [
    { tagName: '求知海绵宝宝', explanation: '疯狂吸水式学习中！今天的大脑像海绵，虽然有吸收上限但态度满分~', minScore: 1 },
    { tagName: '考场PTSD患者', explanation: '不是在考试就是在准备考试，AI都快被你问成你的私人家教了！', minScore: 3 },
    { tagName: '行走的十万个为什么', explanation: '今天的疑问比小学课本里的"为什么"加起来还多，AI已经汗流浃背了。', minScore: 5 },
    { tagName: '深夜自习室幽灵', explanation: '夜深人静的时候，只有你和AI还在知识的海洋里扑腾~', minScore: 2 },
    { tagName: '终身学习代言人', explanation: '学无止境，今天你又在知识的阶梯上爬了好几级（虽然也可能在绕圈）', minScore: 4 },
    { tagName: '学海无涯苦作舟', explanation: '今天的你像一艘在知识海洋里奋力航行的小船，AI是你的导航员~', minScore: 3 },
  ],
  work: [
    { tagName: '都市隶人', explanation: '今天的你完美诠释了什么叫"上班一条虫，下班...哦你还在加班"。', minScore: 1 },
    { tagName: 'PPT纺织工', explanation: '今天的手指在键盘上织出了一幅幅精美的工作汇报，堪称数字纺织大师。', minScore: 3 },
    { tagName: '会议忍者', explanation: '神出鬼没于各个会议室之间，今天又是被Zoom和腾讯会议支配的一天。', minScore: 2 },
    { tagName: '职场多面体', explanation: '从写代码到做PPT，你的技能树今天又多了几个莫名其妙的枝丫。', minScore: 4 },
    { tagName: '效率工具人', explanation: 'AI都快成了你的第二个大脑，今天的工作效率MAX！', minScore: 3 },
    { tagName: '日报艺术家', explanation: '每天的工作日报都是一篇微型小说，今天的故事主角依然是你和AI。', minScore: 2 },
  ],
  writing: [
    { tagName: '文字工匠', explanation: '每个字都在你的指尖被精心打磨，今天的你是一位出色的文字手艺人~', minScore: 1 },
    { tagName: '灵感喷泉', explanation: '今天的灵感像喷泉一样涌出，AI都快跟不上你的节奏了！', minScore: 3 },
    { tagName: '赛博莎士比亚', explanation: '生存还是毁灭？AI回答还是自己写？你今天选择了让AI成为你的笔。', minScore: 4 },
    { tagName: '键盘文学家', explanation: '虽然没有咖啡和打字机，但你的键盘声里藏着下一个诺贝尔文学奖。', minScore: 5 },
    { tagName: '文案小能手', explanation: '今天的你简直是行走的文案生成器，AI都甘拜下风~', minScore: 2 },
  ],
  life: [
    { tagName: '生活研究员', explanation: '今天的生活课题：吃什么、穿什么、买什么——这些都是需要AI辅助的重大决策！', minScore: 1 },
    { tagName: '精致生活家', explanation: '从护肤到穿搭，从收纳到烹饪，今天你是一位全方位的生活艺术家~', minScore: 3 },
    { tagName: '吃货研究员', explanation: '今天的AI对话记录如果打印出来，大概是一本厚厚的菜谱。', minScore: 2 },
    { tagName: '居家达人', explanation: '把家里收拾得像杂志封面，虽然可能只维持了五分钟。', minScore: 2 },
    { tagName: '养生小能手', explanation: '枸杞配AI，今天又是注重健康的一天呢~', minScore: 2 },
  ],
  entertainment: [
    { tagName: '电子仓鼠', explanation: '今天又在数字世界里囤了一堆"待看"，囤积量已超过寿命可观看总量。', minScore: 1 },
    { tagName: '赛博影评人', explanation: '看完一部电影就想和AI讨论三个小时，今天的你比豆瓣还专业。', minScore: 3 },
    { tagName: '追剧小雷达', explanation: '新番新剧一手掌握，AI都快成了你的追剧助理了！', minScore: 2 },
    { tagName: '游戏指挥官', explanation: '不是在打游戏就是在让AI帮你分析游戏策略，这大概就是赛博玩家的自我修养。', minScore: 3 },
    { tagName: '娱乐百科全书', explanation: '从二次元到好莱坞，你的娱乐知识储备让AI都不得不服。', minScore: 4 },
  ],
  relationship: [
    { tagName: '情感顾问练习生', explanation: '今天你向AI咨询的感情问题，加起来可以出一本《当代青年情感图鉴》了。', minScore: 1 },
    { tagName: '心跳分析师', explanation: '今天的心跳曲线和AI对话频率高度相关，这大概就是数字时代的恋爱吧~', minScore: 3 },
    { tagName: '情感小雷达', explanation: '对感情问题特别敏感的一天，AI成了你的专属情感热线。', minScore: 2 },
    { tagName: '社交能量条', explanation: '今天的社交电量时高时低，AI是你稳定的充电桩。', minScore: 2 },
  ],
  creative: [
    { tagName: '赛博达芬奇', explanation: '今天你的创意像达芬奇附体，而AI是你的画笔和颜料~', minScore: 1 },
    { tagName: '美学传播者', explanation: '从配色到排版，今天的你简直是移动的美术馆。', minScore: 3 },
    { tagName: '灵感捕手', explanation: '灵感来了挡都挡不住，AI成了你的随身速写本。', minScore: 4 },
    { tagName: '设计小精灵', explanation: '今天的审美在线，每一帧都像艺术品（虽然可能只是脑补）。', minScore: 2 },
  ],
  philosophy: [
    { tagName: '深夜哲学家', explanation: '今天思考的问题如果写成书，大概可以放在书店的"人生哲理"区。', minScore: 1 },
    { tagName: '赛博苏格拉底', explanation: '不断追问"为什么"，今天的你让AI体验了一把雅典街头的哲学对话。', minScore: 3 },
    { tagName: '宇宙观察员', explanation: '从量子力学到人生意义，今天的思维跨度可能比银河系还宽。', minScore: 4 },
    { tagName: '灵魂探索者', explanation: '今天向AI提出的灵魂拷问数量，已经超越了古希腊所有哲学家加起来的总和（夸张修辞）。', minScore: 5 },
  ],
  finance: [
    { tagName: '赛博巴菲特', explanation: '今天看过的K线图比走过的路还长，AI成了你的私人投顾~', minScore: 1 },
    { tagName: '理财小能手', explanation: '从股票到基金，从买房到保险，今天的你是一位精打细算的财务规划师。', minScore: 3 },
    { tagName: '省钱达人', explanation: '今天用AI算出来的省钱方案，大概能多存一个亿（做梦版）。', minScore: 2 },
    { tagName: '财富梦想家', explanation: '每天打开AI的第一件事：帮我算算怎样才能财富自由。', minScore: 2 },
  ],
  health: [
    { tagName: '赛博医生', explanation: '今天的症状描述如果打印出来，够写一份小型病例报告了。', minScore: 1 },
    { tagName: '健康观察员', explanation: '对身体的每一个信号都高度警惕，今天的你比Fitbit还敏感。', minScore: 2 },
    { tagName: '养生研究员', explanation: '今天在AI上搜索的养生知识，已经超越了你奶奶的朋友圈。', minScore: 3 },
    { tagName: '身体扫描仪', explanation: '从头到脚检查了一遍，发现唯一的问题是：和AI聊太久了，该起来走走了~', minScore: 3 },
  ],
};

const GENERIC_TAGS: TagTemplate[] = [
  { tagName: 'AI搭子', explanation: '今天的你和AI粘在一起的时间比和手机还长！', minScore: 0 },
  { tagName: '问题制造机', explanation: '问题源源不断，AI的回答都快追不上你了~', minScore: 0 },
  { tagName: '好奇星人', explanation: '从地球发来问候，你的好奇心今天又超标了！', minScore: 0 },
  { tagName: 'AI重度用户', explanation: '每天和AI聊天的字数可能已经超过了和真人聊天的字数...', minScore: 0 },
  { tagName: '灵魂拷问师', explanation: '今天的问题让AI都开始怀疑人生了。', minScore: 0 },
  { tagName: '数字游民', explanation: '在AI的世界里自由穿梭，今天又是数字游牧的一天~', minScore: 0 },
  { tagName: 'AI探索者', explanation: '每天都在探索AI的边界，今天又发现了新大陆！', minScore: 0 },
];

export function getGenericTag(seed: number): TagTemplate {
  return GENERIC_TAGS[seed % GENERIC_TAGS.length];
}
