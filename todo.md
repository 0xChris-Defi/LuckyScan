# Luckyscan 项目任务清单

## 当前任务：检查并确保 OG Image 与 Report 页面分数一致

### Phase 1: 检查 Report 页面的分数计算逻辑
- [x] 查看 Report 页面的分数来源
- [x] 确认综合评分的计算公式
- [x] 确认各项分数（六爱、塔罗、梅花、骰子）的来源

### Phase 2: 检查 OG Image 的分数计算逻辑
- [x] 查看 OG Image 的分数来源
- [x] 确认是否使用相同的数据源
- [x] 确认是否使用相同的计算公式

### Phase 3: 对比并修复不一致的地方
- [x] 对比两处的分数计算逻辑
- [x] 修复不一致的地方：直接使用数据库中已计算好的分数
- [x] 确保使用相同的数据源和计算公式

### Phase 4: 测试验证并保存 checkpoint
- [x] 生成测试图片
- [x] 对比 Report 页面和 OG Image 的分数
- [x] 确认所有分数完全一致
- [x] 保存 checkpoint

---

## 历史任务记录

### ✅ 已完成：修复 OG Image 字体显示问题
- 使用 Liberation Sans + Droid Sans Fallback 字体回退
- 所有文本内容（英文、中文、数字、括号）正常显示

### ✅ 已完成：修复 OG Image 分数一致性问题
- OG Image 现在直接从数据库读取已计算好的分数
- 所有分数与 Report 页面完全一致

### ✅ 已完成：修复 OG Image 代币符号 Emoji 显示问题
- [x] 下载并安装 Noto Color Emoji 字体（系统已预装）
- [x] 在 OG Image 生成器中注册 Emoji 字体
- [x] 修复字段名错误：token.symbol → token_info.symbol
- [x] 测试 Emoji 显示效果（成功）
- [x] 保存 checkpoint

### ✅ 已完成：修复 OG Image 底部卡片评级文字乱码
- [x] 修复底部卡片评级文字的字体设置（添加中文字体支持）
- [x] 测试所有文字（中文、括号、Emoji）正常显示
- [x] 保存 checkpoint

### ✅ 已完成：测试底部卡片 Emoji 图标显示
- [x] 将几何图标替换为 Emoji（🔮💎🌸🎲）
- [x] 测试 Emoji 显示效果（成功！彩色 Emoji 完美显示）
- [x] 不需要修复，NotoColorEmoji 字体完美支持

### ✅ 已完成：优化 OG Image 设计
- [x] 修复 Emoji 图标出格问题（调整大小为 32px，位置居中）
- [x] 移除“综合评分”文字（设计更简洁）
- [x] 添加圆环发光效果（shadowBlur: 20，与前端风格一致）
- [x] 测试并保存最终版本

### ✅ 已完成：移除底部卡片 Emoji 图标
- [x] 移除 Emoji 图标渲染代码
- [x] 调整卡片布局（标题上移、分数增大）
- [x] 测试并保存（设计简洁美观）

### ✅ 已完成：调整底部卡片布局居中对称
- [x] 重新计算标题、分数、评级的垂直位置
- [x] 确保三者在卡片内上下居中对称分布
- [x] 测试并保存（完美居中）

### ✅ 已完成：实现 OG Image 缓存机制
- [x] 设计并创建 og_image_cache 表（longtext 存储 Base64）
- [x] 实现缓存逻辑（检查、存储、过期处理）
- [x] 修改 OG Image API 集成缓存
- [x] 测试缓存功能（MISS → HIT 成功）
- [x] 保存 checkpoint

### ✅ 已完成：修复 TypeScript 错误以解决发布失败问题
- [x] 修复 puppeteer 相关的 TypeScript 错误（添加 @ts-ignore）
- [x] 修复 admin logs 类型错误（修复 adminUser null 问题）
- [x] 测试生产构建（成功）
- [x] 重试发布

### ✅ 已完成：完全移除 puppeteer 功能
- [x] 删除 screenshot.ts 文件
- [x] 修改 bot.ts 移除截图功能（直接发送网页链接）
- [x] 测试构建并重试发布（成功）

### ✅ 已完成：修复生产环境 OG Image 字体乱码
- [x] 检查当前字体加载方式（系统路径导致生产环境缺失）
- [x] 将字体文件复制到项目目录（Liberation Sans, Noto Color Emoji）
- [x] 修改 ogImageCanvas.ts 使用项目内字体文件
- [x] 测试并保存 checkpoint（成功）

### ✅ 已完成：更新 README.md 文档
- [x] 查看当前 README.md 并设计新的文档结构
- [x] 编写占卜逻辑算法详解章节（六爱、梅花、塔罗、骰子）
- [x] 编写 Telegram Bot 功能介绍章节
- [x] 整合并保存更新后的 README.md
- [x] 保存 checkpoint

### ✅ 已完成：创建英文版 README 并同步到 GitHub
- [x] 创建 README_EN.md 英文版文档（已存在，已更新）
- [x] 在两个版本顶部添加语言切换链接（已存在）
- [x] 保存 checkpoint 自动同步到 GitHub
