# Luckyscan 项目任务清单

## 当前任务：修复Telegram Bot Token加载和Webhook持久化

### Phase 1: 修复Bot Token加载顺序问题
- [x] 诊断Bot Token加载失败的根本原因（模块加载顺序）
- [x] 修改server/_core/index.ts使用动态导入bot模块
- [x] 验证Production Bot Token正确加载
- [x] 测试Bot响应功能

### Phase 2: 实现Webhook持久化机制
- [ ] 实现环境检测机制（development vs production）
- [ ] 防止开发环境覆盖生产环境的Webhook URL
- [ ] 增强Webhook健康检查，自动恢复掉线的Bot
- [ ] 添加Webhook URL变更日志记录

### Phase 3: 测试并保存检查点
- [ ] 测试Webhook持久化功能
- [ ] 验证开发环境不会影响生产环境
- [x] 保存checkpoint

---

## 历史任务记录

### 当前任务：完善Admin后台网站配置模块

#### Phase 1: 分析当前网站配置模块并规划改进
- [x] 查看当前SiteConfig组件实现
- [x] 查看site_config数据库表结构
- [x] 查看siteRouter API接口
- [x] 规划改进功能列表

#### Phase 2: 实现Logo和Favicon上传功能
- [x] 创建ImageUpload组件（支持拖拽上传）
- [x] 集成S3存储上传功能
- [x] 添加图片预览功能
- [x] 更新后端API支持文件上传
- [x] 替换URL输入为上传组件

#### Phase 3: 扩展社交媒体链接配置
- [x] 添加更多社交媒体平台（Discord、Medium、YouTube、GitHub）
- [x] 更新后端API支持新增配置项
- [x] 优化社交媒体配置UI布局

#### Phase 4: 添加实时预览和配置验证
- [x] 实现配置实时预览功能
- [x] 添加表单验证（URL格式、邮箱格式）
- [x] 添加配置重置功能（重新加载按钮）
- [x] 优化保存成功/失败反馈（toast提示）

#### Phase 5: 测试并保存检查点
- [x] 测试文件上传功能（7个测试用例全部通过）
- [x] 测试配置保存和读取
- [x] 测试表单验证
- [x] 保存检查点

...[保留所有其他历史任务记录]

## 修复CA地址验证问题
- [x] 诊断当前地址验证逻辑
- [x] 支持pump.fun等平台的Solana地址格式
- [x] 测试各种地址格式
- [x] 保存checkpoint

## 添加BNB Chain和多链支持
- [x] 添加BNB Chain到Wagmi配置
- [x] 创建链配置文件（chainConfig.ts）
- [x] 实现地址格式自动检测功能
- [ ] 扩展价格查询API支持多链（BNB/Ethereum/Polygon等）
- [ ] 实现链选择器UI组件
- [ ] 测试各链的代币查询功能
- [x] 保存checkpoint

## 修复热门代币地址大小写问题
- [x] 诊断热门代币数据来源（数据库/API）
- [x] 检查地址存储格式
- [x] 修复地址大小写转换逻辑
- [x] 更新现有数据库中的地址格式
- [x] 测试热门代币点击后的分析功能
- [x] 保存checkpoint

## 修复热门代币卡片价格数据缺失问题
- [x] 检查getHotTokens API返回的数据结构
- [x] 检查前端HotTokens组件的价格渲染逻辑
- [x] 诊断为什么只有PENGUIN有价格数据，其他代币显示“暂无价格数据”
- [x] 检查数据库中存储的价格数据
- [x] 修复价格数据获取和显示逻辑（LEFT JOIN + TokenCard优先使用priceData）
- [x] 测试所有热门代币卡片的价格显示
- [x] 保存checkpoint

## 修复点击热门代币卡片后CA地址没有填入搜索框的问题
- [x] 检查TokenCard组件的onClick事件处理（onClick绑定正确）
- [x] 检查Home组件中handleTokenClick的实现（逻辑正确）
- [x] 诊断：用户确认点击后弹窗没有打开，说明onClick事件根本没有触发
- [ ] 检查是否有元素覆盖在卡片上阻止点击
- [ ] 修复点击事件触发问题
- [ ] 测试点击卡片后的跳转和搜索功能
- [x] 保存checkpoint (version: 296a5708)

## 清零所有热门代币的查询次数
- [x] 执行SQL更新divination_cache表的queryCount字段为0
- [x] 验证更新结果（所有queryCount已清零）

## 确保热门代币最多显示8个
- [x] 检查getHotTokens函数的LIMIT设置
- [x] 修改LIMIT为8，并优化排序逻辑（优先queryCount，其次finalScore）
- [x] 验证显示效果（API返回8个代币）

## 实现热门代币“换一换”功能
- [x] 修改getHotTokens函数，支持offset参数实现分页
- [x] 修改getHotTokens procedure，支持offset输入参数
- [x] 在前端添加“换一换”按钮UI
- [x] 实现前端状态管理（hotTokensOffset）
- [x] 测试分页功能
- [x] 保存checkpoint

## 优化“换一换”按钮的加载动画和交互反馈
- [x] 利用isLoadingHotTokens状态显示加载动画
- [x] 在加载时禁用按钮，防止重复点击
- [x] 添加Loader2图标作为加载指示器
- [x] 测试加载状态切换
- [x] 保存checkpoint

## 隐藏首页“换一换”按钮
- [x] 注释“换一换”按钮UI代码
- [x] 保留后端分页逻辑以备将来使用
- [x] 保存checkpoint

## 为用户系统界面添加Layout导航栏（方案三：混合导航）
- [x] 分析需求并提供Layout设计方案
- [x] 创建/dashboard路由和页面（Dashboard.tsx）
- [x] 配置DashboardLayout的侧边栏菜单（首页、仪表盘、我的分析、历史记录、收藏夹、设置）
- [x] 创建对应的子页面组件（DashboardAnalyses, DashboardHistory, DashboardFavorites, DashboardSettings）
- [x] 修改UserProfileButton，添加"个人中心"菜单项跳转到/dashboard
- [x] 测试响应式布局和路由跳转
- [x] 保存checkpoint

## 实现Dashboard用户中心的核心功能

### 1. 收藏功能
- [x] 设计favorites表schema（用户ID、代币地址、代币名称、代币符号、收藏时间）
- [x] 创建favorites表migration
- [x] 实现后端API：addFavorite, removeFavorite, getFavorites, checkFavorite
- [x] 在ReportDialogV2中添加收藏按钮UI（已存在）
- [x] 实现收藏按钮的点击逻辑（添加/取消收藏）（已存在）
- [x] 更新DashboardFavorites页面，展示收藏列表

### 2. 我的分析页面
- [x] 创建后端API：getUserAnalyses（查询divination_cache表）
- [x] 实现DashboardAnalyses页面UI（卡片列表）
- [x] 展示代币名称、符号、分析时间、总分、等级
- [x] 支持点击查看详情（打开ReportDialogV2）
- [x] 添加分页功能（limit/offset）

### 3. Dashboard仪表盘数据统计
- [x] 创建后端API：getUserStats（总分析次数、收藏数量、平均评分）
- [x] 创建后端API：getAnalysisTrend（最近7天的分析趋势）
- [x] 实现Dashboard页面的统计卡片UI
- [x] 实现趋势图表（简单条形图）
- [x] 添加加载状态和错误处理

### 4. 测试和优化
- [x] 测试收藏功能的增删改查
- [x] 测试我的分析页面的数据展示和详情查看
- [x] 测试Dashboard统计数据的准确性
- [x] 保存checkpoint

## 优化Dashboard功能：添加搜索筛选、优化图表、修复查看详情按钮

### 1. 修复后台页面的查看详情按钮功能
- [x] 检查DashboardAnalyses页面的查看详情按钮
- [x] 检查DashboardHistory页面的查看详情按钮
- [x] 检查DashboardFavorites页面的查看详情按钮
- [x] 确保点击后能正常打开ReportDialogV2
- [x] 测试弹窗显示和数据加载
- [x] 修复数据库schema（添加reportData字段）
- [x] 修复createDivinationCache使用upsert操作
- [x] 修复getUserAnalyses和favorites.list API返回reportData字段
- [x] 从divination_history复制reportData到divination_cache

### 2. 在我的分析和收藏夹页面添加搜索和筛选功能
- [x] 在DashboardAnalyses页面添加搜索框（按代币名称/符号/地址）
- [x] 在DashboardAnalyses页面添加筛选器（按评分、等级）
- [x] 在DashboardFavorites页面添加搜索框
- [x] 在DashboardFavorites页面添加筛选器
- [x] 实现前端搜索和筛选逻辑（使用useMemo优化性能）
- [x] 添加结果统计显示

### 3. 使用Recharts优化Dashboard趋势图表
- [x] 安装recharts依赖
- [x] 替换简单条形图为Recharts折线图（最近7天分析趋势）
- [x] 添加各等级占比饼图（大吉/吉/中平/凶/大凶）
- [x] 添加热门代币排行柱状图（Top 10）
- [x] 优化图表样式（使用主题颜色变量）
- [x] 添加交互功能（Tooltip、Legend）

### 4. 测试和保存
- [x] 测试查看详情功能（我的分析、收藏夹均正常）
- [x] 测试搜索功能（实时过滤，支持代币名称/符号/地址）
- [x] 测试评分筛选功能（高分/中等/低分筛选正常）
- [x] 测试等级筛选功能（大吉/吉/中平/凶/大凶筛选正常）
- [x] 测试图表交互（折线图、饼图、柱状图均正常显示）
- [x] 保存checkpoint (version: 296a5708)

## 在Dashboard添加雷达分析功能

### 1. 设计雷达图数据结构和维度
- [x] 确定雷达图展示的维度（六爱、梅花、塔罗、骰子、综合）
- [x] 设计数据获取逻辑（从现有的divination_cache表获取liuyaoScore/meihuaScore/tarotScore/diceScore/finalScore）
- [x] 确定雷达图的样式和配色方案（使用主题颜色变量）

### 2. 实现雷达图组件
- [x] 使用Recharts的RadarChart组件实现雷达图
- [x] 添加数据处理逻辑（计算各维度的平均分）
- [x] 集成到Dashboard页面（放在评级分布饼图和热门代币排行之间）
- [x] 添加交互功能（Tooltip、Legend）

### 3. 测试和保存
- [x] 测试雷达图数据显示是否正确（五边形雷达图正常显示，各维度标签清晰）
- [x] 测试雷达图交互功能（Tooltip和Legend已集成）
- [x] 保存checkpoint (version: 25dd9678)

## 创建独立的雷达分析页面

### 1. 在Dashboard添加雷达分析快捷入口
- [x] 在Dashboard的menuItems中添加“雷达分析”卡片
- [x] 设置路由为/dashboard/radar
- [x] 使用Target图标

### 2. 创建雷达分析页面
- [x] 创建DashboardRadar.tsx页面组件
- [x] 实现代币选择功能（多选，最多3个，使用Checkbox）
- [x] 实现多代币雷达图对比（支持1-3个代币同时显示）
- [x] 添加平均值雷达图作为基准（默认显示）
- [x] 在App.tsx中添加路由

### 3. 测试和保存
- [ ] 测试快捷入口跳转
- [ ] 测试雷达图显示和交互
- [ ] 保存checkpoint

## 合并重复的历史记录和收藏页面

### 1. 分析重复页面
- [ ] 检查/history (History.tsx)和/dashboard/history (DashboardHistory.tsx)的功能差异
- [ ] 确认是否有前端独立的收藏页面
- [ ] 规划合并方案（统一使用Dashboard版本）

### 2. 删除重复页面并重定向路由
- [x] 保留History.tsx不变（功能完整）
- [x] DashboardHistory直接导入History组件
- [x] 删除/history路由，添加重定向到/dashboard/history
- [x] 删除/favorites路由，添加重定向到/dashboard/favorites
- [x] 更新App.tsx中的路由配置
- [ ] 更新所有指向/history的链接

### 3. 测试并保存
- [x] 测试历史记录页面功能（/history重定向到/dashboard/history正常）
- [x] 测试路由重定向（/favorites重定向到/dashboard/favorites正常）
- [ ] 保存checkpoint

## 复用History页面的雷达对比组件

### 1. 提取History页面的雷达对比组件
- [x] 从History.tsx中提取雷达图和详细对比表格的代码
- [x] 创建独立的RadarComparison组件
- [x] 保持原有的配色方案（青色、绿色、橙色、红色、紫色）
- [x] 包含雷达图和详细对比表### 2. 应用到Dashboard和DashboardRadar页面
- [x] 在Dashboard页面使用RadarComparison组件替换现有的简单雷达图
- [x] 在DashboardRadar页面使用RadarComparison组件
- [x] 确保数据格式正确传递给组件（tokenSymbol, finalScore, liuyaoScore, meihuaScore, tarotScore, diceScore, level）

### 3. 测试功能并保存checkpoint
- [x] 测试Dashboard页面的雷达对比功能
- [x] 测试DashboardRadar页面的雷达对比功能
- [x] 修复发现的问题（NaN问题、checkbox双重触发问题）
- [ ] 保存checkpoint

## 修改Puppeteer使用自带Chromium

- [x] 修改screenshot.ts删除executablePath配置
- [x] 保存checkpoint (version: b746c810)
- [ ] 部署到生产环境测试

## 复用 ReportDialogV2 组件改造 Report 页面

### Phase 1: 提取 ReportDialogV2 的内容组件为独立组件
- [x] 创建 ReportContent.tsx 组件（包含所有子组件）
- [x] 从 ReportDialogV2 中提取所有子组件（TokenHeader, DivinationMeta, LiuyaoModule, MeihuaModule, TarotModule, AstroDiceModule, ScoreSummary）
- [x] 确保组件可以独立使用（不依赖 Dialog 上下文）

### Phase 2: 修改 Report.tsx 使用新组件
- [x] 修改 Report.tsx 使用 ReportContent 组件
- [x] 调整布局为响应式（移动端 400px，桌面端最大 600px 居中）
- [x] 保持深色主题和紧凑布局

### Phase 3: 测试响应式布局并保存检查点
- [x] 测试移动端显示效果
- [x] 测试桌面端显示效果
- [x] 保存checkpoint (version: 22140c47)

## 修复 ReportContent 组件的梅花易数和塔罗牌显示

### Phase 1: 对比 ReportDialogV2 和 ReportContent 的实现差异
- [x] 对比 MeihuaModule 组件的实现（ReportDialogV2 vs ReportContent）
- [x] 对比 TarotModule 组件的实现（ReportDialogV2 vs ReportContent）
- [x] 找出差异点和需要修复的地方

### Phase 2: 修复梅花易数和塔罗牌组件
- [x] 修复 MeihuaModule：显示5个卦象（本卦、互卦、变卦、错卦、综卦），每个卦象都有标题、卦名、下卦名、卦象图、体用标注
- [x] 修复 TarotModule：使用真实的塔罗牌 emoji（从 ReportDialogV2 复制 tarotSymbols）
- [x] 确保样式和布局与弹窗完全一致

### Phase 3: 测试并保存检查点
- [x] 测试梅花易数显示效果（显示5个卦象，带体用标注）
- [x] 测试塔罗牌显示效果（使用真实 emoji：💀 Death、🏚 The Tower、☀️ The Sun）
- [x] 保存checkpoint (version: fcb74e90)

## 为 Report 页面添加截图功能

### Phase 1: 分析 ReportDialogV2 的截图功能实现
- [x] 查看 ReportDialogV2 中的截图按钮和 ExportImage 组件
- [x] 了解 html-to-image 库的使用方式
- [x] 确认截图的触发逻辑和文件命名规则

### Phase 2: 为 Report 页面添加截图按钮和功能
- [x] 在 Report.tsx 的顶部工具栏添加截图按钮（与“返回”和“分享”按钮并列）
- [x] 复用 ReportDialogV2 的 ExportImage 组件或截图逻辑
- [x] 确保截图包含完整的报告内容（代币信息、K线图、六爱、梅花、塔罗、骰子、评分）
- [x] 实现截图下载功能（文件名格式：LuckyScan-{tokenSymbol}-{timestamp}.png）

### Phase 3: 测试截图功能并保存检查点
- [x] 测试截图按钮点击
- [x] 测试截图内容完整性
- [x] 测试截图文件下载
- [x] 保存checkpoint (version: 1d8641dd)

## 修复底部吉凶分数的字体颜色

### Phase 1: 检查当前 ScoreSummary 组件的颜色实现
- [x] 查看 ReportContent.tsx 中 ScoreSummary 组件的代码
- [x] 确认当前的颜色逻辑和评级映射关系
- [x] 对比文档设计中的颜色规则

### Phase 2: 修复吉凶分数的字体颜色逻辑
- [x] 实现根据评级显示不同颜色的逻辑
  - 大吉（80-100）：绿色
  - 吉（60-80）：绿色
  - 中平（40-60）：黄色
  - 凶（20-40）：橙色
  - 大凶（0-20）：红色
- [x] 应用到四个分数（六爱评分、梅花评分、塔罗评分、骰子评分）

### Phase 3: 测试并保存检查点
- [x] 测试不同评级的颜色显示（中平：黄色，吉：绿色）
- [x] 保存checkpoint (version: cdc6c1ce)

## 修复首页 CA 查询失败后按钮无响应问题

### Phase 1: 分析首页查询失败后按钮无响应的原因
- [x] 检查 Home.tsx 中的查询逻辑和状态管理
- [x] 分析 ReportDialogV2.tsx 中的错误处理逻辑
- [x] 确认按钮 disabled 状态的控制逻辑
- [x] 查找导致按钮无法再次点击的根本原因（searchAddress 不变，tRPC 不重新查询）

### Phase 2: 修复按钮状态和错误处理逻辑
- [x] 修复查询失败后的状态重置逻辑（添加 useEffect 监听 queryError）
- [x] 确保错误发生后按钮能够恢复可点击状态（清空 searchAddress）
- [x] 修复 handleSearch 逻辑，支持相同地址的重新查询
- [x] 优化按钮 disabled 状态（添加空值检查）

### Phase 3: 测试修复效果并保存检查点
- [x] 测试查询失败后再次点击的场景（按钮恢复正常）
- [x] 测试连续多次查询失败的场景（第2次、第3次点击均正常触发）
- [x] 保存 checkpoint (version: 3935d482)

## 实现 Report 页面支持 CA 地址切换功能

### Phase 1: 添加地址验证和 tRPC 配置优化
- [x] 在 Report.tsx 中导入地址验证工具函数
- [x] 添加 useEffect 监听 CA 参数变化并进行验证
- [x] 优化 tRPC useQuery 配置，确保 CA 变化时自动重新查询
- [x] 添加 validationError 状态管理

### Phase 2: 优化错误处理和加载状态
- [x] 添加地址格式错误的友好提示页面
- [x] 优化查询失败的错误提示
- [x] 改进加载状态显示（显示"正在切换代币..."）
- [x] 确保错误状态在 CA 变化时正确清除

### Phase 3: 测试 CA 地址切换功能并保存检查点
- [x] 测试在 Report 页面手动修改 URL 的 CA 参数
- [x] 测试输入无效 CA 地址的错误提示
- [x] 测试快速切换多个 CA 地址的场景
- [x] 测试浏览器前进/后退按钮的行为
- [x] 保存 checkpoint (version: 398bf41a)

## 修复后端代码中的 "Cannot access 'now' before initialization" 错误

### Phase 1: 分析并修复 divinationRouter.ts 中的变量初始化错误
- [ ] 检查 server/divinationRouter.ts 第 231 行的代码
- [ ] 找到 'now' 变量的声明和使用位置
- [x] 修复变量初始化顺序问题
- [x] 修复其他 TypeScript 错误（string | null 类型问题）

### Phase 2: 测试修复后的查询功能并保存检查点
- [ ] 测试查询有效的 CA 地址
- [ ] 测试查询无效的 CA 地址
- [x] 确认错误已完全修复
- [x] 保存 checkpoint

## 修复 Report 页面分数显示小数点的问题

### Phase 1: 分析分数显示小数点的原因并给出修复方案
- [ ] 检查 ReportContent.tsx 中的分数显示逻辑
- [ ] 分析浮点数精度问题的原因（5.2000000000000003）
- [ ] 分析塔罗评分显示小数的原因（66.5）
- [x] 给出修复方案文档

### Phase 2: 实现分数格式化逻辑确保显示为整数
- [x] 在 ReportContent.tsx 中添加分数格式化函数
- [ ] 使用 Math.round() 或 toFixed(0) 确保分数显示为整数
- [ ] 确保所有分数（六爻、梅花、塔罗、骰子、综合评分）都使用格式化函数

### Phase 3: 测试修复后的分数显示并保存检查点
- [x] 测试之前显示小数的代币（axUxN2q4AWzHaU6LXmjqQh7KEjaXDPKScjmzwEBpump）
- [x] 测试其他代币的分数显示
- [ ] 确认所有分数都显示为整数
- [ ] 保存 checkpoint

## 修改 Report 页面综合评分圆环颜色，根据评级动态变化

### Phase 1: 分析弹窗的圆环颜色逻辑并应用到 Report 页面
- [ ] 检查 ReportDialogV2.tsx 中的圆环颜色实现逻辑
- [ ] 提取评级对应的颜色映射规则（大吉/吉/中平/凶/大凶）
- [ ] 在 ReportContent.tsx 的 ScoreSummary 组件中应用相同的颜色逻辑
- [ ] 添加发光效果（filter: drop-shadow）

### Phase 2: 测试不同评级的圆环颜色显示并保存检查点
- [x] 测试"中平"评级的圆环颜色（黄色 + 发光）
- [x] 测试"凶"评级的圆环颜色（橙色/红色 + 发光）
- [x] 测试"吉"评级的圆环颜色（绿色 + 发光）
- [ ] 保存 checkpoint

## 优化 Report 页面综合评分圆环的发光效果

### Phase 1: 分析阴影问题并给出优化方案
- [ ] 分析当前 drop-shadow 导致的阴影问题
- [ ] 对比弹窗页面的发光效果实现
- [ ] 给出优化方案（移除 drop-shadow 或调整参数）

### Phase 2: 实现优化方案并测试效果
- [x] 移除或调整 ReportContent.tsx 中的 filter: drop-shadow
- [x] 测试不同评级的圆环显示效果（中平、吉、凶）
- [x] 确认阴影问题已解决

### Phase 3: 保存检查点
- [x] 保存 checkpoint

## 实现动态生成 OG Image 的功能

### Phase 1: 设计 OG Image 生成方案并创建技术文档
- [ ] 分析 OG Image 的技术要求（尺寸、格式、元数据）
- [ ] 设计 OG Image 的视觉布局（代币名称、综合评分、等级、Logo）
- [ ] 选择技术方案（Canvas API vs Puppeteer vs 图片合成库）
- [ ] 创建详细的技术实现文档

### Phase 2: 使用 Python PIL 实现 OG Image 生成
- [x] 创建 Python OG Image 生成脚本（scripts/generate_og_image.py）
- [x] 安装中文字体（Noto Sans CJK）
- [x] 创建 OG Image API 端点（/api/og/:ca）
- [x] 实现 OG Image 生成逻辑（复用设计稿样式）
- [x] 支持动态数据填充（代币信息、评分、卦象、塔罗牌、骰子）

### Phase 3: 集成到 Report 页面并测试
- [x] 在 Report 页面添加动态 OG meta 标签
- [ ] 测试 Telegram 链接预览效果
- [ ] 测试不同评级的 OG Image 显示
- [ ] 优化图片加载速度和缓存策略

### Phase 4: 保存检查点
- [ ] 保存 checkpoint

## 使用 @napi-rs/canvas 实现 OG Image 生成（最终方案）
- [x] 卸载 node-canvas 并安装 @napi-rs/canvas
- [x] 创建 Canvas 绘制脚本（server/ogImageCanvas.ts）
- [x] 实现动态数据填充（代币信息、评分、卦象、塔罗牌、骰子）
- [x] 创建 OG Image API 端点（/api/og/:ca）
- [x] 在 Report 页面添加动态 OG meta 标签
- [x] 测试 OG Image 生成和 API 端点（HTTP 200 OK）
- [x] 测试 OG meta 标签生成（全部正确）
- [x] 修复 OG description 中的 NaN 问题
- [ ] 保存 checkpoint
