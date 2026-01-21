# 移除Stats Row数据列技术方案

**文档版本：** 1.0  
**创建日期：** 2026-01-20  
**作者：** Manus AI

---

## 执行摘要

本文档说明了从ReportDialogV2弹窗的代币信息卡中移除"持币地址数"和"当前市值"数据列的技术方案。经过对多个区块链数据API的详细调研，发现免费API均无法同时提供持币地址数和市值数据，因此决定移除Stats Row整个区域，只保留24h走势K线图作为核心数据展示。

---

## 背景与问题

### 当前实现

ReportDialogV2弹窗的代币信息卡包含一个Stats Row区域，采用4列网格布局：

| 列 | 数据项 | 数据来源 | 状态 |
|----|--------|---------|------|
| 1 | 持币地址数 | 占位数据（789.00） | ❌ 无真实数据源 |
| 2 | 当前市值 | 占位数据（30722613） | ❌ 无真实数据源 |
| 3-4 | 24h走势K线图 | 真实历史价格数据 | ✅ 正常工作 |

### 核心问题

**问题一：免费API无法提供持币地址数和市值数据**

经过对主流区块链数据API的详细调研，发现所有免费方案均存在限制：

**OKX Web3 API**
- 提供持币地址数和市值数据
- 完全免费，无限制
- **问题：** 用户提供的API密钥是OKX交易所API密钥，无法访问Web3 API端点，返回403错误

**Birdeye API**
- Standard套餐（免费）：不包含Token Market Data API，无法获取持币地址数和市值
- Lite套餐（$39/月）：提供完整数据，但需要付费订阅

**DexScreener API**
- 完全免费，无需注册
- 提供市值数据
- **问题：** 不提供持币地址数（该功能在路线图中但尚未实现）

**Solscan Pro API**
- 提供完整数据
- **问题：** 需要付费订阅（$49/月起）

**问题二：显示占位数据会误导用户**

当前Stats Row显示的"持币地址数：789.00"和"当前市值：30722613"是硬编码的占位数据，与实际代币无关。如果不替换为真实数据，会严重误导用户的投资决策。

---

## 解决方案

### 方案选择

经过与用户讨论，确定采用以下方案：

**移除Stats Row整个区域，只保留24h走势K线图**

该方案的优势：
1. **避免误导用户：** 不再显示不准确的占位数据
2. **聚焦核心数据：** 24h走势K线图是用户最关心的价格变化趋势
3. **无需API集成：** 不依赖第三方付费API，降低运营成本
4. **简化UI：** 减少信息密度，提升用户体验

### 技术实现

#### 修改范围

**文件：** `client/src/components/ReportDialogV2.tsx`

**修改内容：**

1. **移除Stats Row区域**（第292-322行）
   - 删除整个4列网格布局
   - 删除持币地址数、当前市值、24h走势的标题和数值显示

2. **保留24h走势K线图**
   - 将K线图从Stats Row中提取出来
   - 作为独立的图表区域放置在代币信息卡下方
   - 添加标题"24小时价格走势"
   - 确保标题居中对齐

3. **移除OKX API相关代码**
   - 删除`trpc.token.getOnchainData.useQuery()`调用
   - 删除`formatMarketCap()`和`formatHolderCount()`函数引用
   - 清理未使用的导入

#### 代码结构

**修改前：**
```tsx
<div className="grid grid-cols-4 gap-4">
  {/* 持币地址数 */}
  <div>...</div>
  
  {/* 当前市值 */}
  <div>...</div>
  
  {/* 24h走势（占2列）*/}
  <div className="col-span-2">
    <div className="text-center">24h走势</div>
    <MiniChart data={priceHistory} />
  </div>
</div>
```

**修改后：**
```tsx
{/* 24小时价格走势 */}
<div className="mt-6">
  <h3 className="text-center text-sm font-medium mb-3">
    24小时价格走势
  </h3>
  <MiniChart data={priceHistory} height={80} />
</div>
```

### 排版优化

**问题：** 之前的"24h走势"标题没有居中对齐，与K线图视觉不对称

**解决：**
- 使用`text-center`类名确保标题居中
- 增加标题与图表之间的间距（`mb-3`）
- 调整K线图高度为80px，提供更好的可读性

---

## 实施计划

### 阶段一：代码修改（15分钟）

1. 打开`client/src/components/ReportDialogV2.tsx`
2. 定位到Stats Row区域（第292-322行）
3. 删除整个Stats Row的`<div className="grid grid-cols-4 gap-4">`块
4. 在原位置添加独立的24h走势图表区域
5. 移除OKX API相关代码和导入

### 阶段二：测试验证（10分钟）

1. 运行`pnpm dev`启动开发服务器
2. 打开浏览器访问首页
3. 点击任意代币卡片打开ReportDialogV2弹窗
4. 验证：
   - Stats Row已完全移除
   - 24h走势K线图正常显示
   - 标题居中对齐
   - 无控制台错误

### 阶段三：保存checkpoint（5分钟）

1. 更新`todo.md`标记任务完成
2. 运行`webdev_save_checkpoint`保存代码快照
3. 记录版本号和修改说明

**总计工时：** 约30分钟

---

## 后续优化建议

### 短期优化（1-2周）

1. **添加价格数值标注**
   - 在K线图上显示当前价格、最高价、最低价
   - 鼠标悬停时显示具体时间点的价格

2. **增加价格变化百分比**
   - 在标题旁显示24h涨跌幅（如：+12.5%）
   - 使用颜色区分涨跌（绿色/红色）

### 长期优化（1-3个月）

1. **订阅付费API**
   - 如果项目获得资金支持，可订阅Birdeye Lite套餐（$39/月）
   - 恢复持币地址数和市值数据显示
   - 提供更丰富的链上数据分析

2. **自建数据索引**
   - 运行Solana全节点
   - 自行索引链上数据
   - 完全控制数据源，无API限制

---

## 风险评估

| 风险 | 影响 | 概率 | 缓解措施 |
|------|------|------|---------|
| 用户期望看到持币地址数和市值 | 中 | 中 | 在弹窗中添加说明："更多数据即将推出" |
| K线图数据不准确 | 高 | 低 | 已使用真实历史价格数据，准确性高 |
| 移除Stats Row后UI显得空洞 | 低 | 低 | 24h走势图本身信息量充足 |

---

## 结论

移除Stats Row数据列是当前最合理的方案。该方案避免了显示不准确的占位数据误导用户，同时保留了最核心的24h价格走势图表。未来如果项目需要更丰富的链上数据，可以订阅付费API或自建数据索引服务。

---

## 附录：API调研详情

### OKX Web3 API调研

**API端点：** `POST https://web3.okx.com/api/v6/dex/market/price-info`

**请求示例：**
```bash
curl --location --request POST 'https://web3.okx.com/api/v6/dex/market/price-info' \
--header 'Content-Type: application/json' \
--header 'OK-ACCESS-KEY: YOUR_API_KEY' \
--header 'OK-ACCESS-SIGN: YOUR_SIGNATURE' \
--header 'OK-ACCESS-PASSPHRASE: YOUR_PASSPHRASE' \
--header 'OK-ACCESS-TIMESTAMP: 2023-10-18T12:21:41.274Z' \
--data-raw '[{
  "chainIndex": "501",
  "tokenContractAddress": "2nP9yKONSGQyZRZMZbhCQjjfuXAEgxBxCkjCgqVzpump"
}]'
```

**响应字段：**
- `holders`：持币地址数 ✅
- `marketCap`：市值 ✅
- `price`：当前价格
- `liquidity`：流动性

**问题：** 用户提供的API密钥是OKX交易所API密钥，无法访问Web3 API，返回403错误。

### Birdeye API调研

**免费套餐（Standard）：**
- 价格：$0
- 额度：30,000 CU/月
- 速率限制：1 RPS
- **限制：** 不包含Token Market Data API

**付费套餐（Lite）：**
- 价格：$39/月
- 额度：1,500,000 CU/月
- 速率限制：15 RPS
- **提供：** Token Market Data API（包含持币地址数和市值）

**API端点：** `GET https://public-api.birdeye.so/defi/v3/token/market-data`

**响应字段：**
```json
{
  "holder": 3498897,
  "market_cap": 100215360861.8438,
  "price": 185.74132384799458,
  "liquidity": 23338480211.61425
}
```

### DexScreener API调研

**API端点：** `GET https://api.dexscreener.com/latest/dex/pairs/{chainId}/{pairId}`

**响应字段：**
```json
{
  "fdv": 1,
  "marketCap": 1,
  "priceUsd": "text",
  "liquidity": {...}
}
```

**限制：** 不提供持币地址数（`holder`字段不存在）

---

**文档结束**
