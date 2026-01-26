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
- [x] 保存checkpoint
## 修复Telegram Bot分析失败问题

### 1. 调查分析失败的原因
- [x] 检查服务器日志，查找错误信息
- [x] 检查Telegram Bot代码的分析逻辑
- [x] 验证合约地址格式是否正确
- [x] 检查API调用是否成功
- [x] 发现问题：webhook URL配置为生产环境URL，导致消息被发送到生产服务器

### 2. 修复发现的问题
- [x] 添加更详细的错误日志（bot.ts, divination.ts, dexscreener.ts）
- [x] 修复错误处理机制（显示详细错误信息）
- [x] 更新webhook URL为开发环境URL
- [x] 重启服务器应用新配置

### 3. 测试修复后的功能
- [x] 测试Telegram Bot分析功能（成功！）
- [x] 验证报告生成和发送功能
- [x] 保存checkpoint

## 修复正式环境Telegram Bot无响应问题

### 1. 调查Bot无响应的原因
- [x] 检查webhook URL配置是否正确
- [x] 检查正式环境服务器是否正常运行
- [x] 检查webhook是否能够接收Telegram消息
- [x] 检查服务器日志查找错误信息
- [x] 验证Bot Token是否正确
- [x] 发现新问题：webhook被重复触发，导致一次请求产生多条分析消息

### 2. 修复发现的问题
- [x] 修复webhook重复触发问题
- [x] 添加消息去重机制（基于update_id）
- [x] 优化错误处理，避免重复发送消息
- [x] 保存checkpoint

### 3. 测试修复后的功能
- [ ] 测试正式环境Bot响应
- [ ] 验证消息处理和报告生成
- [ ] 保存checkpoint

## 实现异步队列处理机制优化Bot响应速度

### 1. 设计异步队列处理机制
- [x] 设计队列数据结构（使用数据库表存储任务）
- [x] 设计任务状态流转（pending → processing → completed/failed）
- [x] 设计后台worker轮询机制
- [x] 设计失败重试策略

### 2. 实现队列系统和后台处理逻辑
- [x] 创建 analysis_queue数据库表
- [x] 实现队列管理函数（enqueue, dequeue, updateStatus）
- [x] 实现后台worker处理逻辑
- [x] 实现失败重试和错误处理

### 3. 修改Bot代码使用异步队列
- [x] 修改消息处理逻辑，快速响应并入队
- [x] 修改分析完成后的通知逻辑
- [x] 添加sendAnalysisResult和sendErrorMessage辅助方法
- [x] 在服务器启动时启动Worker
- [x] 更新错误处理和用户提示
- [x] 测试队列处理流程

### 4. 测试并保存checkpoint
- [x] 重启服务器应用新功能
- [ ] 测试快速响应机制
- [ ] 测试后台分析处理
- [ ] 测试结果推送功能
- [ ] 测试失败重试机制
- [x] 保存checkpoint
## 创建队列监控面板

### 1. 设计队列监控面板的功能和UI布局
- [x] 设计实时统计卡片（pending/processing/completed/failed任务数量）
- [x] 设计性能指标展示（平均处理时间、成功率、失败率）
- [x] 设计任务列表表格（支持筛选、排序、分页）
- [x] 设计任务详情弹窗（显示完整任务信息和错误日志）
- [x] 设计操作功能（重试失败任务、清理旧任务）

### 2. 实现后端API接口
- [x] 实现获取队列统计数据的API（getQueueStats）
- [x] 实现获取任务列表的API（getTaskList，支持筛选和分页）
- [x] 实现获取任务详情的API（getTaskDetail）
- [x] 实现重试失败任务的API（retryTask, retryAllFailed）
- [x] 实现清理旧任务的API（cleanupOldTasks）
- [x] 实现删除任务的API（deleteTask）
- [x] 在routers.ts中注册queueMonitorRouter

### 3. 实现前端监控页面
- [x] 创建QueueMonitor页面组件
- [x] 实现实时统计卡片UI
- [x] 实现性能指标图表
- [x] 实现任务列表表格
- [x] 实现任务详情弹窗
- [x] 实现自动刷新机制（每5秒）
- [x] 添加到Admin后台导航菜单
- [x] 在App.tsx中添加路由

### 4. 测试并保存checkpoint
- [ ] 测试统计数据准确性
- [ ] 测试任务列表筛选和分页
- [ ] 测试重试和清理功能
- [ ] 保存checkpoint
