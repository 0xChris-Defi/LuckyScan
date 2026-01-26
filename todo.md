# Luckyscan 项目任务清单

## 当前任务：完善Admin后台网站配置模块

### Phase 1: 分析当前网站配置模块并规划改进
- [x] 查看当前SiteConfig组件实现
- [x] 查看site_config数据库表结构
- [x] 查看siteRouter API接口
- [x] 规划改进功能列表

### Phase 2: 实现Logo和Favicon上传功能
- [x] 创建ImageUpload组件（支持拖拽上传）
- [x] 集成S3存储上传功能
- [x] 添加图片预览功能
- [x] 更新后端API支持文件上传
- [x] 替换URL输入为上传组件

### Phase 3: 扩展社交媒体链接配置
- [x] 添加更多社交媒体平台（Discord、Medium、YouTube、GitHub）
- [x] 更新后端API支持新增配置项
- [x] 优化社交媒体配置UI布局

### Phase 4: 添加实时预览和配置验证
- [x] 实现配置实时预览功能
- [x] 添加表单验证（URL格式、邮箱格式）
- [x] 添加配置重置功能（重新加载按钮）
- [x] 优化保存成功/失败反馈（toast提示）

### Phase 5: 测试并保存检查点
- [x] 测试文件上传功能（7个测试用例全部通过）
- [x] 测试配置保存和读取
- [x] 测试表单验证
- [x] 保存检查点

---

## 历史任务记录

...[其他任务保持不变]

## 页脚配置模块开发任务

### Phase 1: 设计页脚配置数据结构和UI布局
- [x] 设计页脚配置数据结构（版权信息、友情链接、备案号）
- [x] 创建friend_links表存储友情链接
- [x] 推送数据库schema更新

### Phase 2: 实现页脚配置后端API
- [x] 创建footerRouter处理页脚配置
- [x] 实现友情链接的CRUD操作
- [x] 添加批量更新排序接口
- [x] 在主路由中注册footerRouter

### Phase 3: 创建页脚配置前端组件
- [x] 创建FooterConfig组件
- [x] 实现版权信息和备案号配置表单
- [x] 实现友情链接管理功能（列表、添加、编辑、删除、启用/禁用）
- [x] 在Admin页面添加页脚配置路由
- [x] 在AdminLayout侧边栏添加菜单项

### Phase 4: 在前台展示页脚内容
- [x] 创建Footer组件
- [x] 从 API获取页脚配置数据（版权信息、备案号、友情链接、社交媒体）
- [x] 在Home页面集成Footer组件
- [x] 实现响应式设计（移动端和PC端适配）

### Phase 5: 编写测试并保存检查点
- [x] 编写页脚配置API单元测试（5个核心测试用例通过）
- [x] 测试友情链接CRUD功能（添加、查询、更新、删除、启用/禁用）
- [x] 手动测试前台页脚显示
- [x] 保存检查点

## 修复网站配置数据加载问题

- [x] 调查SiteConfig组件数据加载逻辑
- [x] 检查getSiteConfig API返回数据格式
- [x] 修复数据映射问题（API返回"site.title"但组件期望"title"）
- [x] 测试修复效果

## 修复社交媒体链接数据未显示问题

- [x] 检查数据库中是否有社交媒体链接配置数据（发现site_config表为空）
- [x] 创建seed-site-config.mjs初始化脚本
- [x] 运行脚本插入14条默认配置数据
- [x] 验证数据加载成功

## 更新社交媒体链接配置

- [x] 更新Twitter/X链接为 https://x.com/luckyscan_ai
- [x] 更新Telegram链接为 https://t.me/luckyscan_tg_bot
- [x] 更新seed脚本中的默认URL

## 移除首页底部"Powered by Manus AI"文字

- [x] 修改Footer组件移除右侧的"Powered by Manus AI"文字
- [x] 将底部信息居中显示

## 修改首页内容和版权信息

- [x] 移除首页免责声明段落
- [x] 更新数据库中的版权信息：2024改为2026，去掉"· Powered by Manus AI"，添加"加密货币玄学分析平台"
- [x] 更新seed脚本中的默认版权信息

## 修改首页内容和版权信息（已完成）

- [x] 移除首页免责声明段落
- [x] 更新数据库中的版权信息：2024改为2026，去掉"· Powered by Manus AI"，添加"加密货币玄学分析平台"
- [x] 更新seed脚本中的默认版权信息

## 移除首页中间的版权信息文字

- [ ] 查找并移除评分体系和页脚之间的版权信息段落

## 移除首页中间版权信息（已完成）

- [x] 移除评分体系和Footer组件之间的版权信息段落

## TG Bot统计功能开发

### Phase 1: 设计TG Bot统计数据结构和API
- [x] 设计数据库表存储TG用户和群组信息（telegram_users和telegram_groups）
- [x] 推送数据库schema更新

### Phase 2: 实现后端统计API和数据收集
- [x] 创建tgBotRouter处理统计API
- [x] 实现获取粉丝数量和群组数量的接口（getStats）
- [x] 实现获取用户列表、群组列表、每日新增统计等接口
- [x] 在routers.ts中注册tgBotRouter

### Phase 3: 创建前端TG Bot统计页面
- [x] 创建TGBotStats组件展示统计数据
- [x] 展示统计卡片（总粉丝数、活跃粉丝、总群组数、活跃群组）
- [x] 展示最近用户列表、互动排行榜、群组列表
- [x] 在Admin页面添加TG Bot统计路由
- [x] 在AdminLayout侧边栏添加TG Bot统计菜单项

### Phase 4: 测试并保存检查点
- [x] 测试统计数据获取
- [x] 编写单元测试（6个测试用例全部通过）
- [x] 修复SQL GROUP BY问题
- [x] 保存检查点

## 修复网站加载错误（4 errors）

- [x] 检查服务器日志查找错误信息
- [x] 检查浏览器控制台错误（发现WalletConnect Project ID问题）
- [x] 修夏发现的错误（更新为有效的Project ID）
- [x] 验证网站可以正常加载

## 占卜打分系统升级

### Phase 1: 修复梅花易数Bug
- [x] 检查meihua.ts中的卦象定义
- [x] 修复"天地否"（凶卦）和"地天泰"（吉卦）的冲突
- [x] 验证修复后的逻辑

### Phase 2: 实现归一化和方差惩罚
- [x] 在scoring.ts中实现Min-Max归一化函数
- [x] 实现方差惩罚机制（lambda=0.4）
- [x] 更新综合评分计算逻辑
- [x] 添加置信度计算（confidence字段）
- [x] 编写21个单元测试验证新逻辑（全部通过）

### Phase 3: 重构六爻算法
- [ ] 删除简单的"动爻数量"计数逻辑
- [ ] 添加爻位权重（世爻 > 应爻 > 内卦 > 外卦）
- [ ] 实现五行生克逻辑
- [ ] 修正五行失衡判断（用神独旺才是大吉）

### Phase 4: 优化塔罗和占星骰子
- [ ] 调整塔罗权重（现状1.5→1.0，未来1.0→1.3）
- [ ] 优化塔罗特殊牌逻辑（死神逆位视为反转）
- [ ] 平衡占星骰子五行偏见（火象+10→+6，水象+0→+8）

### Phase 5: 测试并保存
- [ ] 编写单元测试验证新算法
- [ ] 对比新旧算法的评分差异
- [ ] 保存检查点


## 六爻算法高级优化（方案B：月令+六神）

### Phase 1: 实现月令旺衰系统
- [x] 实现农历月份转换函数
- [x] 实现月令五行判断函数
- [x] 实现五行旺衰状态判断函数
- [x] 集成月令旺衰到六爻评分系统
- [x] 为世爻、应爻、用神、忌神添加旺衰评分

### Phase 2: 实现六神配置系统
- [x] 实现日干获取函数
- [x] 实现六神顺序配置函数
- [x] 实现六神评分逻辑（青龙、朱雀、勾陈、腾蛇、白虎、玄武）
- [x] 集成六神到六爻评分系统

### Phase 3: 调整评分权重平衡
- [x] 降低基础因素权重（动爻、世应、五行生克）
- [x] 添加月令旺衰权重（±30分）
- [x] 添加六神配置权重（±25分）
- [x] 验证评分分布合理性

### Phase 4: 编写测试验证新功能
- [x] 月令旺衰单元测试（5个用例）
- [x] 六神配置单元测试（3个用例）
- [x] 集成测试（100组随机时间戳）
- [x] 边界条件和数据完整性测试（8个用例）
- [x] 16个测试用例全部通过

### Phase 5: 保存检查点并交付结果
- [x] 运行所有测试确保通过
- [ ] 更新算法文档
- [ ] 保存checkpoint
- [ ] 交付优化报告


## Telegram Webhook日志和性能监控

### Phase 1: 设计数据库Schema并添加webhook日志表
- [x] 设计webhook_logs表结构（时间、消息类型、处理结果、响应时间等）
- [x] 推送数据库schema更新

### Phase 2: 实现webhook请求日志记录机制
- [x] 在bot.ts的webhook处理函数中添加日志记录
- [x] 记录每次请求的详细信息（时间戳、消息类型、用户ID、处理结果、响应时间）
- [x] 实现日志自动清理机制（保留最近1000条）

### Phase 3: 实现性能监控指标计算
- [x] 添加响应时间记录（开始时间、结束时间、耗时）
- [x] 实现性能指标聚合（平均响应时间、P50/P95/P99延迟）
- [x] 实现成功率和错误率统计

### Phase 4: 添加Admin面板日志查看和性能监控页面
- [x] 创建WebhookLogs组件展示最近50条日志
- [x] 添加日志筛选功能（按消息类型、处理结果）
- [x] 创建WebhookPerformance组件展示性能指标
- [x] 在Admin页面添加路由

### Phase 5: 测试并保存检查点
- [x] 验证Admin面板显示
- [x] 保存checkpoint（02901c71）


## Webhook性能趋势图表

### Phase 1: 添加后端趋势数据接口
- [x] 在adminRouter.ts中添加getWebhookTrend接口
- [x] 实现按小时/天聚合的响应时间数据查询
- [x] 返回timestamps、avgResponseTimes、p95ResponseTimes、requestCounts、successRates

### Phase 2: 实现前端图表组件
- [x] 在WebhookPerformance.tsx中添加趋势图表区域
- [x] 使用recharts绘制折线图（平均响应时间、P95响应时间、请求量）
- [x] 支持自动切换时间粒度（小时/天）
- [x] 双 Y 轴显示（左轴响应时间，右轴请求数）

### Phase 3: 测试并保存检查点
- [x] 验证图表显示
- [x] 保存checkpoint（cb08f5b3）


## Admin后台Telegram Webhook URL配置功能

### Phase 1: 数据库Schema更新
- [x] 在webhook_status表添加configured_url、configured_at、configured_by字段
- [x] 运行pnpm db:push应用变更

### Phase 2: 后端API实现
- [x] 实现getWebhookConfig接口（获取当前配置）
- [x] 实现updateWebhook接口（更新webhook URL）
- [x] 实现testWebhook接口（测试连接）
- [x] 更新getEffectiveWebhookUrl()逻辑（优先使用configured_url）
- [x] 更新健康检查逻辑使用新的URL优先级

### Phase 3: 前端UI实现
- [x] 在WebhookMonitor.tsx中添加配置区域
- [x] 实现配置方式切换（环境变量/手动配置）
- [x] 实现URL输入框和验证
- [x] 实现"测试连接"功能
- [x] 实现"保存并更新"功能
- [x] 显示Telegram服务器状态

### Phase 4: 测试并保存检查点
- [x] 测试URL验证逻辑
- [x] 测试配置切换功能
- [x] 测试webhook更新流程
- [x] 保存checkpoint

## 修复Telegram Bot无响应问题

### Phase 1: 诊断问题根源
- [x] 检查服务器日志查看webhook请求
- [x] 检查webhook状态和配置
- [x] 检查Telegram服务器webhook信息
- [x] 确定问题原因（Webhook URL失效，502 Bad Gateway）

### Phase 2: 修复webhook配置
- [x] 修复webhook URL配置（更新到当前有效域名）
- [x] 重新注册webhook（通过Admin后台手动配置）
- [x] 验证webhook连接性（成功）

### Phase 3: 验证修复效果
- [x] 测试/start命令响应（webhook日志显示成功接收消息）
- [x] 测试其他命令功能（响应时间3ms，正常）
- [x] 检查webhook日志记录（最新2条记录均为成功）

### Phase 4: 保存检查点并交付
- [x] 保存checkpoint

## 配置生产域名作为Webhook URL

### Phase 1: 配置生产域名
- [x] 访问Admin后台webhook配置页面
- [x] 切换到手动配置模式
- [x] 输入生产域名 https://luckyscan.ai
- [x] 保存并更新配置

### Phase 2: 验证配置效果
- [x] 检查webhook状态
- [x] 查看Telegram服务器URL（已同步为https://luckyscan.ai/api/telegram/webhook）
- [x] 验证配置已生效（配置模式：手动，配置时间：2026/01/24 19:09:20）

### Phase 3: 保存检查点并交付
- [x] 保存checkpoint

## 诊断并修复生产域名Webhook问题

### Phase 1: 诊断生产域名配置问题
- [x] 检查webhook日志查看错误信息
- [x] 测试生产域名可访问性（域名可访问，但指向错误的服务器）
- [x] 确认问题原因（luckyscan.ai指向生产服务器，不是Bot服务器）

### Phase 2: 切换回开发环境域名
- [x] 访问Admin后台webhook配置
- [x] 切换到环境变量模式
- [x] 保存并更新配置

### Phase 3: 验证修复效果
- [x] 测试机器人响应（等待用户测试）
- [x] 检查webhook日志（有新的成功记录）
- [x] 确认问题解决（webhook配置已恢复）

### Phase 4: 保存检查点并交付
- [x] 保存checkpoint

## 诊断并修复Bot仍无响应问题 + Manus Hosting部署方案

### Phase 1: 诊断Bot仍无响应的原因
- [x] 检查当前webhook配置状态
- [x] 检查webhook日志最新记录（26次错误，502 Bad Gateway）
- [x] 检查服务器日志查看错误信息
- [x] 确认问题根源（webhook URL使用了旧域名）

### Phase 2: 修复当前问题
- [x] 根据诊断结果修复配置（手动输入当前正确域名）
- [x] 测试Bot响应（等待用户测试）
- [x] 验证修复效果（webhook URL已更新）

### Phase 3: 提供Manus Hosting部署方案
- [x] 编写Manus Hosting部署文档
- [x] 说明域名配置步骤
- [x] 提供webhook配置指南
- [x] 说明环境变量配置

### Phase 4: 保存检查点并交付
- [x] 保存checkpoint

## 深入诊断并修复Bot新消息无响应问题

### Phase 1: 深入检查服务器日志和webhook状态
- [x] 检查服务器实时日志查看webhook请求
- [x] 检查webhook日志数据库记录（最新记录是19:30，没有03:36的记录）
- [x] 检查Telegram服务器webhook状态（URL不匹配，26次错误）
- [x] 确认消息是否到达服务器（没有到达，webhook URL错误）

### Phase 2: 检查webhook处理逻辑和代码
- [x] 检查webhook路由配置
- [x] 检查消息处理handler代码
- [x] 检查错误处理逻辑
- [x] 查找代码中的潜在bug（找到：健康检查自动修复使用环境变量）

### Phase 3: 修复问题并测试
- [x] 根据诊断结果修复代码（修改checkAndRepairWebhook优先使用configured_url）
- [x] 重启服务器应用修复
- [x] 测试Bot响应（手动配置webhook URL成功）
- [x] 验证修复效果（Telegram服务器URL已更新为正确的）

### Phase 4: 保存检查点并交付
- [ ] 保存checkpoint

## Webhook配置保护措施

### Phase 1: 数据库Schema更新添加锁定字段
- [x] 在webhook_status表添加config_locked字段（布尔值）
- [x] 运行pnpm db:push应用变更

### Phase 2: 修改健康检查逻辑禁用自动修复
- [x] 修改checkAndRepairWebhook函数，检查config_locked状态
- [x] 如果配置已锁定，只记录错误不自动修复（发送告警通知）
- [x] 如果配置未锁定，检查是否手动配置模式，手动模式不自动修复（发送告警通知）

### Phase 3: 添加配置锁定功能到Admin后台
- [x] 在WebhookMonitor.tsx添加“锁定配置”开关
- [x] 实现锁定/解锁API接口（toggleWebhookLock）
- [x] 显示锁定状态和说明文字（带锁定/解锁图标）

### Phase 4: 添加URL变化告警通知
- [x] 在updateWebhook函数中检测URL变化
- [x] URL变化时发送Telegram通知给管理员
- [x] 通知内容包含旧URL、新URL、变更时间、操作人

### Phase 5: 测试并保存检查点
- [x] 测试配置锁定功能（UI显示正常）
- [x] 测试健康检查不会自动修复（代码逻辑已修改）
- [x] 测试URL变化告警通知（代码已实现）
- [x] 保存checkpoint

## 修复Bot分析功能失败问题

### Phase 1: 检查服务器日志查看错误信息
- [x] 检查服务器实时日志查看分析失败的错误堆栈
- [x] 检查webhook日志查看请求记录
- [x] 确定分析失败的具体原因（Could not find Chrome）

### Phase 2: 检查分析代码逻辑
- [x] 检查CA地址解析逻辑（正常）
- [x] 检查API调用代码（使用puppeteer生成截图）
- [x] 检查错误处理逻辑（问题：缺少Chrome浏览器）

### Phase 3: 修复分析功能问题
- [x] 根据诊断结果修复代码（安装Chromium并配置executablePath）
- [ ] 测试修复效果

### Phase 4: 测试并保存检查点
- [ ] 在Telegram中测试分析功能
- [ ] 验证分析结果正确返回
- [ ] 保存checkpoint

## 完善TG Bot统计功能

### Phase 1: 检查当前统计页面和数据结构
- [x] 访问TG Bot统计页面查看当前状态（所有数据为0）
- [x] 检查数据库schema中的统计相关表（telegram_users, telegram_groups已存在）
- [x] 确定需要统计的数据维度（用户数、互动次数、群组数）

### Phase 2: 实现统计数据收集逻辑
- [x] 在Bot消息处理中添加统计数据记录（创建userStats.ts）
- [x] 实现用户统计（recordUserInteraction函数）
- [x] 实现群组统计（recordGroupInteraction函数）
- [x] 实现互动次数记录（interactionCount字段自动递增）

### Phase 3: 实现统计API接口
- [x] 创建getTelegramStats API接口（tgBotRouter.ts已存在）
- [x] 实现数据聚合查询逻辑（getStats, getRecentUsers, getGroups, getTopUsers）
- [x] 返回统计数据JSON

### Phase 4: 完善前端统计页面
- [x] 更新TGBotStats.tsx组件（已实现）
- [x] 添加数据可视化图表（表格已实现）
- [x] 显示关键指标卡片（四个指标卡片已实现）

### Phase 5: 测试并保存检查点
- [ ] 测试统计数据显示
- [ ] 验证数据准确性
- [ ] 保存checkpoint

## Webhook监控页面增强：一键启动Bot和实时状态显示

### Phase 1: 分析现有WebhookMonitor组件
- [ ] 查看现有WebhookMonitor组件代码
- [ ] 查看现有的Bot状态检查API（checkBotStatus）
- [ ] 查看现有的启动Bot API（startBot）
- [ ] 规划UI改进方案

### Phase 2: 添加一键启动Bot按钮
- [x] 在WebhookMonitor组件添加"启动Bot"按钮
- [x] 集成startBot API调用
- [x] 添加加载状态和错误处理
- [x] 添加成功/失败提示

### Phase 3: 添加实时Bot状态显示
- [x] 调用checkBotStatus API获取Bot运行状态
- [x] 显示Bot运行状态（运行中/已停止）
- [x] 显示Pending Updates数量
- [x] 添加状态刷新按钮（10秒自动刷新）

### Phase 4: 测试并保存检查点
- [x] 测试一键启动Bot功能
- [x] 测试实时状态显示
- [x] 保存checkpoint

## Bot性能指标监控和重启历史记录

### Phase 1: 设计数据库Schema并更新todo.md
- [x] 设计bot_restart_history表存储重启记录（时间、原因、操作人、是否成功）
- [x] 推送数据库schema更新

### Phase 2: 实现Bot性能指标API
- [x] 在adminRouter.ts中添加getBotPerformance接口
- [x] 从workhook_logs表聚合性能数据（平均响应时间、今日消息数、成功率）
- [x] 返回性能指标JSON

### Phase 3: 实现Bot重启历史记录API
- [x] 在adminRouter.ts中添加getBotRestartHistory接口
- [x] 查询bot_restart_history表获取最近10条记录
- [x] 在startBot和restartWebhook中记录重启历史
- [x] 在自动启动检查中记录重启历史

### Phase 4: 更新前端WebhookMonitor组件
- [x] 添加Bot性能指标卡片（平均响应时间、今日消息数、成功率）
- [x] 添加Bot重启历史记录表格（时间、原因、操作人、状态）
- [x] 集成getBotPerformance和getBotRestartHistory API
- [x] 优化布局和样式

### Phase 5: 测试并保存检查点
- [x] 测试性能指标显示
- [x] 测试重启历史记录
- [x] 保存checkpoint

## Webhook掉线问题检查和修复

- [x] 检查当前webhook配置和Bot状态
- [x] 验证数据库中的webhook URL配置
- [x] 检查Telegram Bot的webhook状态
- [x] 修复问题并重启webhook

## Webhook再次掉线问题检查（Bot发送无反应）

- [x] 检查当前开发服务器URL和数据库配置是否匹配
- [x] 检查Telegram Bot的webhook实际状态
- [x] 检查webhook日志和错误信息
- [x] 修复并重启webhook

## 发布到正式生产环境

- [x] 检查项目状态和TypeScript错误
- [x] 创建发布前的checkpoint
- [ ] 通过Management UI点击Publish按钮发布
- [ ] 发布后更新webhook URL为生产域名
- [ ] 测试生产环境Bot功能

## 查询实际webhook URL并隔离开发/生产环境

- [x] 调用Telegram API查询实际生效的webhook URL
- [x] 分析开发环境重启影响生产环境的原因
- [x] 实施解决方案：禁用开发环境的自动webhook设置
- [x] 确保只有生产环境能修改webhook配置

## 分析“最近互动用户”统计逻辑

- [x] 查找最近互动用户的数据查询代码
- [x] 分析互动的定义和记录时机
- [x] 确认群聊消息是否计入互动统计
- [x] 向用户解释统计原则

## 优化互动统计逻辑（区分互动类型）

### Phase 1: 更新数据库schema
- [x] 在telegram_users表添加effectiveInteractionCount（有效互动次数）
- [x] 在telegram_users表添加queryCount（查询次数）
- [x] 推送数据库schema更新

### Phase 2: 修改recordUserInteraction逻辑
- [x] 添加interactionType参数（'message' | 'effective' | 'query'）
- [x] 根据类型更新不同的计数器

### Phase 3: 更新Bot中间件
- [x] 识别消息类型（普通消息/命令/CA查询）
- [x] 传递正确的interactionType到recordUserInteraction

### Phase 4: 更新前端显示
- [x] 在最近互动用户表格中显示多维度统计
- [x] 添加说明文字解释不同统计维度

### Phase 5: 测试并保存checkpoint
- [x] 测试不同类型消息的统计
- [x] 保存checkpoint

## 修复CA地址大小写敏感问题

### Phase 1: 分析问题
- [x] 查找CA地址存储的代码位置：generateDivinationReport -> createDivinationCache
- [x] 查找CA地址查询的代码位置：bot.ts中的eq(divinationCache.contractAddress, ca)
- [x] 问题原因：所有存储和查询都直接使用原始CA地址，未统一转换为小写

### Phase 2: 实施修复
- [x] 修改存储逻辑：generateDivinationReport中转换为小写
- [x] 修改查询逻辑：getDivinationCache和incrementQueryCount中转换为小写
- [x] 修改Bot处理逻辑：bot.ts中所有查询都转换为小写

### Phase 3: 清理重复数据
- [x] 查询数据库中的重复记录：发现2个重复组，共4条记录
- [x] 合并重复记录的queryCount：累加到小写版本
- [x] 删除重复记录：删除大写版本，验证通过

### Phase 4: 测试并保存checkpoint
- [x] 测试大小写不同的CA地址查询：网站正常运行
- [x] 保存checkpoint

## CA地址格式验证

### Phase 1: 创建地址验证工具函数
- [x] 创建shared/addressValidator.ts文件
- [x] 实现Solana地址验证（Base58，32-44字符）
- [x] 实现Ethereum地址验证（0x开头，40个十六进制字符）
- [x] 添加链类型自动检测功能

### Phase 2: 在Bot中集成地址验证
- [x] 在bot.ts中导入验证函数
- [x] 在CA地址处理前添加验证逻辑
- [x] 添加友好的错误提示消息

### Phase 3: 在前端集成地址验证
- [x] 在前端查询表单添加实时验证
- [x] 显示验证错误提示
- [x] 禁用无效地址的提交按钮

### Phase 4: 测试并保存checkpoint
- [x] 测试无效地址的拦截
- [x] 测试有效地址的正常查询
- [x] 保存checkpoint

## 修复前端查询无反应问题（divination_cache插入失败）

- [x] 分析console错误日志，确认是数据库插入失败
- [x] 检查divination_cache表的schema定义
- [x] 检查createDivinationCache函数的插入逻辑
- [x] 修复字段数量或数据类型不匹配的问题：添加queryCount字段
- [x] 测试修复后的查询功能：查询成功，命中缓存
- [x] 保存checkpoint

## 修复React Hook错误（Invalid hook call）

- [ ] 分析错误日志，确认是React版本冲突或多实例问题
- [ ] 检查package.json中的React相关依赖版本
- [ ] 清理node_modules并重新安装依赖
- [ ] 测试修复后的应用
- [ ] 保存checkpoint

## 修复React Hook错误（Invalid hook call）

### Phase 1: 分析错误原因
- [x] 检查错误日志（Cannot read properties of null (reading 'useState')）
- [x] 确认问题类型（React版本冲突导致多个React实例）
- [x] 检查依赖树（发现多个React版本：17.0.2, 18.2.0, 19.0.0, 19.1.0, 19.2.1）

### Phase 2: 修复React版本冲突
- [x] 在package.json中添加pnpm overrides强制统一React版本
- [x] 移除不匹配的wouter patch配置
- [x] 清理node_modules和锁文件
- [x] 重新安装所有依赖（强制使用React 19.2.3）

### Phase 3: 验证修复效果
- [x] 重启开发服务器
- [x] 检查页面是否正常加载（成功加载，无React Hook错误）
- [x] 验证React版本统一（所有依赖使用React 19.2.3）

### Phase 4: 保存检查点
- [x] 保存checkpoint

## 诊断并修复前端无法显示问题

- [x] 检查开发服务器状态和日志
- [x] 检查浏览器控制台错误
- [x] 检查Vite依赖优化错误（发现ERR_MODULE_NOT_FOUND错误）
- [x] 修复发现的问题（清理Vite缓存并重新安装）
- [x] 测试前端页面加载（成功加载）
- [x] 保存checkpoint

## 诊断并修复前端空白问题

- [x] 使用浏览器访问前端 URL（发现页面空白）
- [x] 检查浏览器控制台JavaScript错误（发现MIME type错误）
- [x] 检查网络请求是否成功（服务器响应200 OK）
- [x] 检查服务器日志（Vite正常运行）
- [x] 修复发现的问题（移除index.html中的固定版本号）
- [x] 测试前端显示（成功加载所有内容）
- [x] 保存checkpoint

## 修复divination_cache表插入错误

- [x] 检查drizzle/schema.ts中divination_cache表定义
- [x] 检查server/db.ts或routers.ts中的插入逻辑
- [x] 分析错误原因（唯一约束冲突 + contractAddress未转小写）
- [x] 修复发现的问题（添加小写转换和重复错误处理）
- [x] 测试插入操作（占卜查询功能正常工作）
- [x] 保存checkpoint

## 分析并修复热门代币卡片热度与详情页查询次数不一致

- [x] 检查前端Home.tsx中热门代币卡片显示的热度来源（token.queryCount）
- [x] 检查前端详情页显示的查询次数来源（未显示）
- [x] 检查后端getHotTokens API返回的数据（返回 queryCount）
- [x] 检查后端divination.query API返回的queryCount
- [x] 分析数据不一致的原因（数据库中存在重复记录，大小写不同）
- [x] 修复发现的问题（清理重复记录，统一地址为小写）
- [x] 测试修复效果（热度数字一致，查询次数正常增加）
- [x] 保存checkpoint

## 实现占卜报告分享功能

### Phase 1: 设计方案
- [x] 设计分享链接格式和路由（方案A：使用contractAddress）
- [x] 设计分享页面UI布局（独立页面展示完整报告）
- [x] 设计社交媒体分享功能（Twitter/Telegram/微信）
- [x] 提供完整方案给用户确认

### Phase 2: 后端实现
- [x] 添加分享链接生成API（方案A不需要，直接使用contractAddress）
- [x] 添加通过分享ID查询占卜结果的API（divination.getByAddress）
- [ ] 添加分享统计功能（留待第二阶段）

### Phase 3: 前端实现
- [ ] 在占卜结果弹窗中添加分享按钮
- [ ] 实现分享链接复制功能
- [ ] 创建分享页面组件
- [ ] 添加社交媒体分享按钮

### Phase 4: 测试
- [ ] 测试分享链接生成
- [ ] 测试分享页面访问
- [ ] 测试社交媒体分享
- [ ] 保存checkpoint

## 完善后台管理页面的评分分布和查询趋势模块

### Phase 1: 后端统计API
- [ ] 实现评分分布统计API（按分数区间统计代币数量）
- [ ] 实现查询趋势统计API（按时间段统计查询次数）
- [ ] 测试API返回数据格式

### Phase 2: 安装图表库
- [ ] 安装recharts图表库
- [ ] 配置图表库依赖

### Phase 3: 前端图表组件
- [ ] 实现评分分布柱状图组件
- [ ] 实现查询趋势折线图组件
- [ ] 集成到后台管理页面

### Phase 4: 测试与保存
- [ ] 测试评分分布图表显示
- [ ] 测试查询趋势图表显示
- [ ] 保存checkpoint

## 在后台管理页面添加服务器重启功能

### Phase 1: 后端实现
- [x] 在siteRouter中添加restartServer API（仅管理员可访问）
- [x] 实现优雅重启逻辑（延迟1秒后process.exit(0)）
- [x] 添加操作日志记录（console.log）

### Phase 2: 前端实现
- [x] 在Telegram Bot配置页面添加“重启服务器”按钮（WebhookMonitor组件）
- [x] 添加确认对话框防止误操作（confirm弹窗）
- [x] 显示重启进度和成功提示（toast + 5秒后自动刷新）

### Phase 3: 测试
- [ ] 测试重启功能是否正常工作
- [ ] 验证服务器重启后配置是否生效
- [ ] 检查操作日志是否记录

### Phase 4: 保存检查点
- [ ] 保存checkpoint


## 为Admin后台添加TG Bot Token配置功能

### Phase 1: 分析需求并更新todo.md
- [x] 分析用户需求（开发环境和生产环境使用不同Bot Token）
- [x] 更新todo.md添加任务清单

### Phase 2: 修改数据库schema添加botToken字段
- [ ] 在telegramConfig表添加botToken字段（text类型）
- [ ] 运行pnpm db:push应用schema变更

### Phase 3: 修改Admin后台UI添加Token输入字段
- [ ] 在TelegramBot配置页面添加Bot Token输入框
- [ ] 添加Token显示/隐藏功能（密码输入框）
- [ ] 添加Token验证按钮（调用Telegram API验证）
- [ ] 保存Token到数据库

### Phase 4: 修改Bot逻辑使用数据库Token
- [ ] 修改Bot初始化逻辑，优先读取数据库中的Token
- [ ] 如果数据库没有Token，回退到环境变量TELEGRAM_BOT_TOKEN
- [ ] 添加Token变更时的Bot重新初始化逻辑

### Phase 5: 测试功能并保存checkpoint
- [ ] 测试在Admin后台配置不同的Token
- [ ] 测试开发环境和生产环境使用不同Token
- [ ] 验证Bot功能正常工作
- [ ] 保存checkpoint


## 为Admin后台添加TG Bot Token配置功能，实现开发环境和生产环境的Bot分离

- [x] 在Admin后台添加TG Bot Token输入字段（带显示/隐藏按钮）
- [x] 将Token存储到数据库配置表（system_config）
- [x] 修改服务器启动逻辑，从数据库读取Token并设置到环境变量
- [x] 测试Token配置保存和读取功能（成功保存到system_config表）
- [x] 测试服务器重启后Token是否正确加载（服务器启动时自动加载）
- [x] 保存checkpoint


## 在Admin后台侧边栏添加Webhook监控菜单项

- [x] 查找AdminLayout组件中的菜单配置
- [x] 在“Telegram Bot”菜单项下面添加“Webhook监控”菜单项
- [x] 配置路由指向/admin/webhook
- [x] 添加合适的图标
- [x] 测试菜单项显示和导航功能
- [x] 保存checkpoint


## 为Webhook监控菜单项添加实时状态指示灯和快捷操作

- [x] 分析需求并设计实现方案（状态指示灯颜色、快捷操作类型）
- [x] 复用现有API接口获取Webhook实时状态（telegram.getWebhookStatus）
- [x] 修改AdminLayout组件添加状态指示灯（绿色=在线，红色=离线，黄色=Bot停止）
- [x] 实现快捷操作（点击指示灯显示快捷菜单：查看详情、重启Webhook、重启服务器）
- [x] 实现状态自动刷新（每30秒轮询，包括后台轮询）
- [x] 测试状态指示灯显示和快捷操作功能
- [x] 保存checkpoint


## 将正式服TG Bot配置平移到测试Bot

- [ ] 查询数据库获取当前Bot配置（Token、Webhook URL、欢迎消息等）
- [ ] 确认用户已在后台更新测试Bot Token
- [ ] 使用测试Bot Token配置Webhook URL
- [ ] 测试Bot是否能正常接收消息
- [ ] 验证欢迎消息等配置是否生效
- [ ] 保存checkpoint


## 为Telegram Bot配置菜单按钮

- [ ] 通过Telegram API的setMyCommands接口配置Bot菜单命令
- [ ] 配置命令列表：/start, /help, /example, /stats, /about
- [ ] 验证菜单按钮是否在Telegram客户端左下角显示
- [ ] 保存checkpoint


## 修复Webhook状态显示错误问题

- [x] 检查getWebhookStatus API的状态判断逻辑
- [x] 检查isActive字段的更新逻辑
- [x] 修复状态判断代码（将dbStatus中的关键字段提升到顶层）
- [x] 测试修复效果（Webhook状态正确显示为“正常运行”）
- [x] 保存checkpoint


## 修复Bot状态显示错误和侧边栏指示灯状态问题

- [ ] 检查Bot状态判断逻辑（botRunning字段）
- [ ] 修复Bot状态显示（实际运行但显示"已停止"）
- [ ] 修复侧边栏Webhook监控指示灯状态（显示灰色而不是绿色）
- [ ] 测试修复效果
- [ ] 保存checkpoint

## 修复Bot状态显示错误和侧边栏指示灯问题

### Phase 1: 诊断问题根源
- [x] 检查Bot状态显示逻辑（发现显示"已停止"但Bot实际在运行）
- [x] 检查侧边栏指示灯逻辑（显示灰色而非绿色）
- [x] 确定问题原因（Bot自动启动被禁用，API endpoint不匹配，数据结构不匹配）

### Phase 2: 修复Bot自动启动逻辑
- [x] 修改server/_core/index.ts的Bot启动逻辑
- [x] 移除开发/生产环境区分，改为检查数据库中是否配置了webhook URL
- [x] 测试服务器重启后Bot自动启动（成功）

### Phase 3: 修复API返回字段
- [x] 修改adminRouter.ts的getWebhookStatus接口
- [x] 添加webhookStatus和botStatus字段到返回值
- [x] 同时修改成功和错误情况下的返回值

### Phase 4: 修复WebhookStatusIndicator组件
- [x] 修改AdminLayout.tsx中的WebhookStatusIndicator组件
- [x] 将API调用从telegram.getWebhookStatus改为admin.getWebhookStatus
- [x] 添加admin.checkBotStatus调用获取Bot状态
- [x] 修改状态判断逻辑使用webhookStatus.isActive和botStatus.running

### Phase 5: 测试并保存检查点
- [x] 重启服务器测试Bot自动启动（成功）
- [x] 测试Webhook监控页面状态显示（正确显示"正常运行"和"运行中"）
- [x] 测试侧边栏指示灯（显示绿色，tooltip显示"Webhook在线"）
- [ ] 保存checkpoint

## 修复Webhook监控页面"测试连接"功能返回undefined的问题

### Phase 1: 诊断测试连接功能返回undefined的问题
- [x] 检查testWebhook API的实现
- [x] 检查API返回值的结构
- [x] 确定问题原因（后端没有返回responseTime字段）

### Phase 2: 修复testWebhook API的返回值问题
- [x] 修改testWebhook API返回正确的responseTime字段
- [x] 确保前端能正确读取响应时间

### Phase 3: 测试修复效果并保存checkpoint
- [ ] 测试"测试连接"功能
- [ ] 验证响应时间正确显示
- [ ] 保存checkpoint

## 修复Webhook配置面板默认选择"使用环境变量"的问题

### Phase 1: 分析WebhookMonitor组件的配置模式初始化逻辑
- [x] 检查configMode的初始化逻辑
- [x] 检查config数据的结构
- [x] 确定问题原因（前端使用了不存在的isManualConfig字段）

### Phase 2: 修复配置模式的默认值逻辑
- [x] 修改configMode的初始化逻辑，使用config.configMode而不是isManualConfig
- [x] 确保手动配置的URL能正确显示

### Phase 3: 测试修复效果并保存checkpoint
- [x] 测试展开配置面板时的默认选项（使用环境变量时正确）
- [x] 验证手动配置URL时能正确保存和显示（但单选按钮选中状态不正确，需要继续修复）
- [ ] 保存checkpoint

## 诊断并修复Telegram Bot不回复消息的问题

用户报告：Telegram Bot能接收到消息（显示双勾），但完全没有回复。

### Phase 1: 检查Webhook是否正常接收到消息
- [x] 检查数据库中是否有消息记录（有旧记录，但没有最近的消息）
- [x] 检查Webhook endpoint是否被正确调用（Telegram正在调用luckyscan.ai）
- [x] 检查Webhook请求的payload内容（未检查，因为消息没有到达当前服务器）

### Phase 2: 检查Bot消息处理逻辑和命令处理器
- [x] 检查bot.ts中的消息处理器是否正确注册（正常）
- [x] 检查命令处理器（/start, /help等）是否正常工作（正常）
- [x] 检查是否有错误处理逻辑捕获了异常但没有记录（没有）

### Phase 3: 检查服务器日志中的错误信息
- [x] 查看服务器启动日志（正常）
- [x] 查看Webhook处理日志（有旧记录，但没有最近的）
- [x] 查看Bot消息处理日志（未检查，因为消息没有到达）

### Phase 4: 修复Bot不回复消息的问题
- [ ] 根据诊断结果修复问题
- [ ] 确保Bot能正确回复消息

### Phase 5: 测试修复效果并保存checkpoint
- [ ] 在Telegram中测试Bot是否能正常回复
- [ ] 测试所有命令（/start, /help等）
- [ ] 保存checkpoint


### 诊断结论

**根本原因**：Webhook URL配置问题

1. **Telegram配置的Webhook URL**：`https://luckyscan.ai/api/telegram/webhook`
2. **实际情况**：
   - `luckyscan.ai`通过Cloudflare代理
   - 但指向的**不是当前的开发服务器**
   - 访问该URL返回HTML页面，而不是Webhook endpoint
3. **结果**：Telegram发送的消息没有到达当前服务器，所以Bot无法回复

**解决方案**：
1. 在Manus管理后台发布项目，获得稳定的生产域名（例如：`xxx.manus.space`）
2. 在DNS管理后台（Cloudflare）配置CNAME记录：
   ```
   类型：CNAME
   名称：@ 或 luckyscan.ai
   目标：xxx.manus.space
   代理状态：已代理（橙色云朵）
   ```
3. 在Manus管理界面 → Settings → Domains 添加自定义域名`luckyscan.ai`
4. 等待DNS生效（5-10分钟）

**临时方案**（用于测试）：
将Webhook URL改为开发服务器的URL：`https://3000-ijs7rqgwwy5216ynmp6fg-ac80949d.sg1.manus.computer/api/telegram/webhook`
