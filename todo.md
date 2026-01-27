# Luckyscan 项目任务清单

## 当前任务：重新设计并实现简化版 OG Image

### Phase 1: 设计简化版 OG Image UI 方案
- [x] 参考 Report 页面底部 UI
- [x] 设计布局：顶部标题 + 中央大圆环 + 底部分数卡片 + 品牌区
- [x] 确定配色方案（根据评级颜色）

### Phase 2: 重写 ogImageCanvas.ts 实现新设计
- [x] 清理旧代码，保留基础结构
- [x] 实现顶部“综合评分”标题
- [x] 实现中央大圆环（280px 直径）
- [x] 实现底部 4 个分数卡片（六爱、塔罗、梅花、骰子）
- [x] 实现底部品牌区（LuckyScan + Slogan）

### Phase 3: 测试生成效果
- [x] 生成测试图片
- [x] 与参考 UI 对比
- [x] 调整细节（分数四舍五入为整数）

### Phase 4: 保存 checkpoint 并交付
- [ ] 保存 checkpoint
- [ ] 交付给用户

---

## 历史任务记录

### ✅ 已完成：OG Image 功能初版
- 实现了动态生成 OG Image 的功能
- 使用 @napi-rs/canvas 绘制 1200×630 PNG 图片
- API 端点 `/api/og/:ca` 已集成到 Report 页面

### ❌ 已放弃：复刻复杂设计稿
- 尝试复刻包含六爻卦象、梅花易数、塔罗牌、占星骰子的复杂设计
- 遇到塔罗牌 emoji 显示问题（@napi-rs/canvas 限制）
- 用户建议简化设计，只展示分数
