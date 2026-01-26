# 占卜报告分享功能设计方案

## 一、功能概述

为LuckyScan平台添加占卜报告分享功能，允许用户通过唯一链接分享特定代币的占卜结果给其他人，无需对方重新查询即可查看完整的占卜报告。

---

## 二、核心功能设计

### 2.1 分享链接格式

**方案A：使用contractAddress作为唯一标识（推荐）**
```
https://luckyscan.ai/share/{contractAddress}
```

**优点**：
- 简洁直观，URL包含代币地址信息
- 无需额外的数据库表存储分享记录
- 直接复用现有的divination_cache表数据
- SEO友好，搜索引擎可以索引代币地址

**缺点**：
- 无法追踪分享统计数据（谁分享了、被访问多少次）
- 无法为同一代币创建多个不同的分享链接

**方案B：使用短ID作为唯一标识**
```
https://luckyscan.ai/share/{shortId}
```

**优点**：
- 可以追踪分享统计（分享次数、访问次数、分享来源）
- 链接更短，适合社交媒体分享
- 可以为同一代币创建多个分享链接（用于不同渠道）
- 可以添加过期时间、访问密码等高级功能

**缺点**：
- 需要额外的数据库表存储分享记录
- URL不包含代币信息，不够直观

**推荐方案：方案A（使用contractAddress）**

理由：
1. 当前系统已经有完善的divination_cache缓存机制
2. 分享功能的核心目标是"快速分享占卜结果"，而非"追踪分享数据"
3. 实现简单，无需额外的数据库表和复杂逻辑
4. 如果未来需要分享统计，可以在方案A基础上添加访问日志记录

---

### 2.2 数据库设计

**方案A（推荐）：无需新增表**

直接使用现有的`divination_cache`表，通过`contractAddress`查询占卜结果。

**方案B：新增shares表（可选，用于高级功能）**

```sql
CREATE TABLE shares (
  id INT AUTO_INCREMENT PRIMARY KEY,
  shareId VARCHAR(10) UNIQUE NOT NULL,  -- 短ID，如 "a1b2c3d4"
  contractAddress VARCHAR(255) NOT NULL,
  userId INT,  -- 分享者ID（可选）
  shareCount INT DEFAULT 0,  -- 分享次数
  viewCount INT DEFAULT 0,  -- 被访问次数
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expiresAt TIMESTAMP NULL,  -- 过期时间（可选）
  INDEX idx_shareId (shareId),
  INDEX idx_contractAddress (contractAddress)
);
```

---

### 2.3 后端API设计

#### API 1: 生成分享链接（方案A不需要此API）

```typescript
// 方案B需要
divination.createShare
  .input: { contractAddress: string }
  .output: { shareId: string, shareUrl: string }
```

#### API 2: 通过分享ID获取占卜结果

```typescript
// 方案A
divination.getByAddress
  .input: { contractAddress: string }
  .output: DivinationResult

// 方案B
divination.getByShareId
  .input: { shareId: string }
  .output: DivinationResult
```

---

### 2.4 前端UI设计

#### 2.4.1 分享按钮位置

在占卜结果弹窗的右上角添加"分享"按钮，与"关闭"按钮并列。

```
┌─────────────────────────────────────┐
│  [分享] [关闭]                       │
│                                     │
│  PsyopAnime 占卜报告                │
│  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━   │
│  六爻排盘 | 梅花易数 | 塔罗牌 | 骰子  │
│  ...                                │
└─────────────────────────────────────┘
```

#### 2.4.2 分享弹窗设计

点击"分享"按钮后，弹出分享选项卡：

```
┌─────────────────────────────────────┐
│  分享占卜报告                        │
│  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━   │
│                                     │
│  分享链接：                          │
│  ┌─────────────────────────────┐   │
│  │ https://luckyscan.ai/share/... │ [复制] │
│  └─────────────────────────────┘   │
│                                     │
│  或分享到：                          │
│  [Twitter] [Telegram] [微信] [复制]  │
│                                     │
└─────────────────────────────────────┘
```

#### 2.4.3 分享页面设计

访问分享链接后，展示完整的占卜报告页面：

**页面结构**：
1. 顶部导航栏：显示LuckyScan Logo和"查看更多代币"按钮
2. 代币信息卡片：显示代币名称、符号、价格、涨跌幅
3. 占卜结果展示：与弹窗中的布局一致，展示六爻、梅花、塔罗、骰子
4. 底部行动按钮：
   - "查询我的代币"：跳转到首页
   - "分享给朋友"：再次分享
5. 页脚：版权信息和社交媒体链接

**SEO优化**：
- 页面标题：`{tokenSymbol} 占卜报告 - LuckyScan`
- Meta描述：`查看 {tokenName} 的六爻、梅花、塔罗、占星骰子占卜分析结果`
- Open Graph标签：用于社交媒体分享预览

---

### 2.5 社交媒体分享功能

#### Twitter分享

```javascript
const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
  `我刚在 LuckyScan 查询了 ${tokenSymbol} 的占卜结果！综合评分：${finalScore}分 (${rating})`
)}&url=${encodeURIComponent(shareUrl)}`;
```

#### Telegram分享

```javascript
const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(
  `${tokenSymbol} 占卜报告 - LuckyScan`
)}`;
```

#### 微信分享

由于微信限制，无法直接通过URL分享，需要：
1. 生成二维码
2. 用户扫码分享到微信

---

## 三、实现优先级

### 第一阶段（MVP）：
1. ✅ 使用方案A（contractAddress作为分享ID）
2. ✅ 实现分享链接复制功能
3. ✅ 创建分享页面（`/share/{contractAddress}`）
4. ✅ 添加Twitter和Telegram分享按钮

### 第二阶段（增强）：
1. 添加分享统计功能（访问次数、分享来源）
2. 生成分享海报图片（用于社交媒体预览）
3. 添加微信二维码分享
4. 添加分享链接过期时间设置

### 第三阶段（高级）：
1. 实现方案B（短ID分享）
2. 添加分享密码保护
3. 添加分享链接自定义功能
4. 添加分享数据分析面板

---

## 四、技术实现要点

### 4.1 路由配置

```typescript
// client/src/App.tsx
<Route path="/share/:contractAddress" component={SharePage} />
```

### 4.2 后端API实现

```typescript
// server/divinationRouter.ts
getByAddress: publicProcedure
  .input(z.object({ contractAddress: z.string() }))
  .query(async ({ input }) => {
    const result = await getDivinationCache(input.contractAddress);
    if (!result) {
      throw new TRPCError({ code: 'NOT_FOUND', message: '未找到占卜记录' });
    }
    return result;
  }),
```

### 4.3 前端分享组件

```typescript
// client/src/components/ShareButton.tsx
const ShareButton = ({ contractAddress, tokenSymbol }) => {
  const shareUrl = `${window.location.origin}/share/${contractAddress}`;
  
  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    toast.success('分享链接已复制');
  };
  
  const handleTwitterShare = () => {
    window.open(twitterUrl, '_blank');
  };
  
  // ...
};
```

### 4.4 SEO优化

```typescript
// client/src/pages/SharePage.tsx
<Helmet>
  <title>{tokenSymbol} 占卜报告 - LuckyScan</title>
  <meta name="description" content={`查看 ${tokenName} 的占卜分析`} />
  <meta property="og:title" content={`${tokenSymbol} 占卜报告`} />
  <meta property="og:description" content={`综合评分：${finalScore}分`} />
  <meta property="og:url" content={shareUrl} />
</Helmet>
```

---

## 五、用户体验优化

### 5.1 分享链接预览

当用户将分享链接发送到社交媒体时，应显示丰富的预览卡片：

**预览内容**：
- 标题：`{tokenSymbol} 占卜报告`
- 描述：`综合评分：{finalScore}分 ({rating}) | 六爻、梅花、塔罗、占星骰子`
- 图片：代币Logo或占卜结果截图

### 5.2 移动端适配

分享页面应完全适配移动端，确保：
- 响应式布局
- 触摸友好的按钮大小
- 快速加载速度

### 5.3 访问统计

在分享页面底部显示：
- "已有 X 人查看此报告"
- "查询时间：X 分钟前"

---

## 六、安全性考虑

### 6.1 防止滥用

1. 限制分享链接的访问频率（IP限流）
2. 添加Cloudflare防护（防DDoS）
3. 监控异常访问模式

### 6.2 隐私保护

1. 分享链接不包含用户个人信息
2. 占卜结果是公开的，不涉及隐私数据
3. 可选：添加"仅限好友查看"功能（需要登录验证）

---

## 七、数据监控

### 7.1 关键指标

1. 分享链接生成次数
2. 分享链接访问次数
3. 分享转化率（访问 → 查询自己的代币）
4. 社交媒体分享渠道分布

### 7.2 实现方式

```typescript
// 简单的访问日志记录
await db.insert(shareAccessLogs).values({
  contractAddress,
  referrer: req.headers.referer,
  userAgent: req.headers['user-agent'],
  ipAddress: req.ip,
});
```

---

## 八、总结

**推荐实现方案**：

1. **第一阶段（立即实现）**：
   - 使用方案A（contractAddress作为分享ID）
   - 实现基础分享功能（复制链接、Twitter、Telegram）
   - 创建独立的分享页面

2. **第二阶段（1-2周后）**：
   - 添加分享统计和访问日志
   - 优化SEO和社交媒体预览
   - 添加微信二维码分享

3. **第三阶段（按需）**：
   - 实现方案B（短ID分享）
   - 添加高级功能（密码保护、自定义链接）

**预估工作量**：
- 第一阶段：4-6小时
- 第二阶段：2-3小时
- 第三阶段：6-8小时

**技术风险**：
- 低风险：使用现有技术栈，无需引入新依赖
- 主要挑战：SEO优化和社交媒体预览卡片配置
