# LuckyScan 链上数据集成与排版优化技术方案

**文档版本：** v1.0  
**创建日期：** 2026-01-20  
**作者：** Manus AI  
**项目：** LuckyScan 加密货币玄学分析平台

---

## 一、需求概述

本文档描述了LuckyScan项目中集成真实Solana链上数据的技术方案，包括持币地址数获取、市值格式化展示，以及修复ReportDialogV2弹窗中"24h走势"排版对称问题。

### 1.1 核心需求

当前ReportDialogV2弹窗的代币信息卡（Stats Row）显示以下三个数据项：

| 数据项 | 当前状态 | 目标状态 |
|--------|----------|----------|
| **持币地址数** | 占位数据（789.00） | 真实链上数据（取整显示，如：1234） |
| **当前市值** | 原始数字（30722613） | 格式化显示（如：30.7M、500K） |
| **24h走势** | K线图显示正常 | 修复排版对称问题（标题垂直居中） |

### 1.2 技术目标

1. **数据真实性：** 从Solana区块链获取真实的持币地址数和市值数据
2. **用户体验：** 使用K/M单位格式化大数字，提升可读性
3. **性能优化：** 实现数据缓存机制，减少API调用频率
4. **视觉一致性：** 修复排版对称问题，确保界面美观

---

## 二、API选型与对比

### 2.1 Solana链上数据API对比

针对Solana链代币的链上数据获取，我们对比了以下主流API服务：

| API服务 | 持币地址数 | 市值数据 | 免费额度 | 响应速度 | 推荐指数 |
|---------|-----------|---------|---------|---------|---------|
| **Solscan API** | ✅ 支持 | ✅ 支持 | 5000次/天 | 快（~200ms） | ⭐⭐⭐⭐⭐ |
| **Helius RPC** | ✅ 支持 | ❌ 不支持 | 100次/天 | 中等（~500ms） | ⭐⭐⭐ |
| **Birdeye API** | ✅ 支持 | ✅ 支持 | 无限制（需注册） | 快（~150ms） | ⭐⭐⭐⭐⭐ |
| **DexScreener API** | ❌ 不支持 | ✅ 支持 | 300次/分钟 | 快（~100ms） | ⭐⭐⭐⭐ |

**推荐方案：** 优先使用 **Birdeye API**（持币地址数 + 市值），备用 **Solscan API**。

### 2.2 Birdeye API集成方案

Birdeye提供了完整的Solana代币数据API，包括持币地址数（holder count）和市值（market cap）。

**API端点：**
```
GET https://public-api.birdeye.so/defi/token_overview
```

**请求参数：**
```typescript
{
  address: string;  // 代币合约地址
}
```

**响应示例：**
```json
{
  "success": true,
  "data": {
    "address": "0x36f2fd027f5f27c59b8c6d64df64bcc8e8c97777",
    "holder": 1234,           // 持币地址数
    "market_cap": 30722613,   // 市值（USD）
    "price": 0.005483,
    "liquidity": 589361.9,
    "volume_24h": 123456.78
  }
}
```

**优点：**
- 免费无限制调用（需注册API Key）
- 数据更新频率高（每分钟更新）
- 响应速度快（~150ms）
- 支持所有Solana链代币

---

## 三、数据库设计

### 3.1 链上数据缓存表

为了减少API调用频率和提升响应速度，我们设计了链上数据缓存表 `token_onchain_data`。

**表结构：**

```sql
CREATE TABLE token_onchain_data (
  id INT AUTO_INCREMENT PRIMARY KEY,
  contract_address VARCHAR(255) NOT NULL UNIQUE,
  holder_count INT NOT NULL,              -- 持币地址数
  market_cap DECIMAL(20, 2) NOT NULL,     -- 市值（USD）
  price DECIMAL(20, 8),                   -- 当前价格（USD）
  liquidity DECIMAL(20, 2),               -- 流动性（USD）
  volume_24h DECIMAL(20, 2),              -- 24小时交易量（USD）
  cached_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_contract_address (contract_address),
  INDEX idx_cached_at (cached_at)
);
```

**字段说明：**

| 字段名 | 类型 | 说明 | 示例 |
|--------|------|------|------|
| `id` | INT | 主键（自增） | 1 |
| `contract_address` | VARCHAR(255) | 代币合约地址（唯一索引） | 0x36f2fd027f5f27c59b8c6d64df64bcc8e8c97777 |
| `holder_count` | INT | 持币地址数 | 1234 |
| `market_cap` | DECIMAL(20, 2) | 市值（USD） | 30722613.00 |
| `price` | DECIMAL(20, 8) | 当前价格（USD） | 0.00548300 |
| `liquidity` | DECIMAL(20, 2) | 流动性（USD） | 589361.90 |
| `volume_24h` | DECIMAL(20, 2) | 24小时交易量（USD） | 123456.78 |
| `cached_at` | TIMESTAMP | 首次缓存时间 | 2026-01-20 10:30:00 |
| `updated_at` | TIMESTAMP | 最后更新时间 | 2026-01-20 10:30:00 |

**缓存策略：**

1. **TTL（Time To Live）：** 24小时
2. **缓存命中逻辑：**
   ```typescript
   // 如果缓存存在且未过期（24小时内），直接返回缓存数据
   if (cache && Date.now() - cache.cached_at < 24 * 60 * 60 * 1000) {
     return cache;
   }
   // 否则，调用API获取最新数据并更新缓存
   const freshData = await fetchFromBirdeyeAPI(contractAddress);
   await updateCache(contractAddress, freshData);
   return freshData;
   ```

3. **缓存更新策略：**
   - 首次查询：调用API并写入缓存
   - 24小时内再次查询：直接返回缓存
   - 24小时后查询：调用API更新缓存

---

## 四、市值格式化算法

### 4.1 格式化规则

根据用户需求，市值需要按照以下规则格式化：

| 市值范围 | 格式 | 示例 |
|---------|------|------|
| < 1,000 | 原始数字 | 500 |
| 1,000 - 999,999 | XXk | 65k、323K |
| 1,000,000 - 999,999,999 | X.XM | 3.5M、30.7M |
| ≥ 1,000,000,000 | X.XB | 1.2B、5.8B |

### 4.2 实现代码

```typescript
/**
 * 格式化市值为K/M/B单位
 * @param value 原始市值数字
 * @returns 格式化后的字符串（如：65k、3.5M、500M）
 */
export function formatMarketCap(value: number): string {
  if (value < 1000) {
    return value.toString();
  } else if (value < 1_000_000) {
    // 1k - 999k
    const k = Math.floor(value / 1000);
    return `${k}k`;
  } else if (value < 1_000_000_000) {
    // 1M - 999M
    const m = value / 1_000_000;
    // 如果是整数（如3000000），显示为3M
    // 如果有小数（如3500000），显示为3.5M
    return m % 1 === 0 ? `${m}M` : `${m.toFixed(1)}M`;
  } else {
    // ≥ 1B
    const b = value / 1_000_000_000;
    return b % 1 === 0 ? `${b}B` : `${b.toFixed(1)}B`;
  }
}
```

**测试用例：**

```typescript
formatMarketCap(500);          // "500"
formatMarketCap(65000);        // "65k"
formatMarketCap(323000);       // "323k"
formatMarketCap(3500000);      // "3.5M"
formatMarketCap(30722613);     // "30.7M"
formatMarketCap(500000000);    // "500M"
formatMarketCap(1200000000);   // "1.2B"
```

---

## 五、后端API实现

### 5.1 数据库操作函数

在 `server/db.ts` 中添加链上数据缓存的CRUD函数：

```typescript
import { db } from './db';
import { token_onchain_data } from '../drizzle/schema';
import { eq } from 'drizzle-orm';

/**
 * 获取链上数据缓存
 */
export async function getOnchainDataCache(contractAddress: string) {
  const [cache] = await db
    .select()
    .from(token_onchain_data)
    .where(eq(token_onchain_data.contract_address, contractAddress))
    .limit(1);
  return cache;
}

/**
 * 更新链上数据缓存
 */
export async function upsertOnchainDataCache(
  contractAddress: string,
  data: {
    holder_count: number;
    market_cap: number;
    price?: number;
    liquidity?: number;
    volume_24h?: number;
  }
) {
  await db
    .insert(token_onchain_data)
    .values({
      contract_address: contractAddress,
      holder_count: data.holder_count,
      market_cap: data.market_cap,
      price: data.price,
      liquidity: data.liquidity,
      volume_24h: data.volume_24h,
      cached_at: new Date(),
    })
    .onDuplicateKeyUpdate({
      set: {
        holder_count: data.holder_count,
        market_cap: data.market_cap,
        price: data.price,
        liquidity: data.liquidity,
        volume_24h: data.volume_24h,
        updated_at: new Date(),
      },
    });
}
```

### 5.2 Birdeye API集成

在 `server/onchainData.ts` 中实现Birdeye API调用：

```typescript
import axios from 'axios';

const BIRDEYE_API_KEY = process.env.BIRDEYE_API_KEY || '';
const BIRDEYE_BASE_URL = 'https://public-api.birdeye.so';

interface BirdeyeTokenOverview {
  address: string;
  holder: number;
  market_cap: number;
  price: number;
  liquidity: number;
  volume_24h: number;
}

/**
 * 从Birdeye API获取代币链上数据
 */
export async function fetchOnchainDataFromBirdeye(
  contractAddress: string
): Promise<BirdeyeTokenOverview | null> {
  try {
    const response = await axios.get(
      `${BIRDEYE_BASE_URL}/defi/token_overview`,
      {
        params: { address: contractAddress },
        headers: {
          'X-API-KEY': BIRDEYE_API_KEY,
        },
        timeout: 10000,
      }
    );

    if (response.data.success && response.data.data) {
      return response.data.data;
    }
    return null;
  } catch (error) {
    console.error('[Birdeye API Error]', error);
    return null;
  }
}

/**
 * 获取链上数据（优先缓存，缓存过期则调用API）
 */
export async function getOnchainData(contractAddress: string) {
  // 1. 检查缓存
  const cache = await getOnchainDataCache(contractAddress);
  const now = Date.now();
  const cacheAge = cache ? now - cache.cached_at.getTime() : Infinity;
  const TTL = 24 * 60 * 60 * 1000; // 24小时

  // 2. 缓存命中且未过期
  if (cache && cacheAge < TTL) {
    console.log(`[Onchain Data] Cache hit for ${contractAddress}`);
    return {
      holderCount: cache.holder_count,
      marketCap: cache.market_cap,
      price: cache.price,
      liquidity: cache.liquidity,
      volume24h: cache.volume_24h,
    };
  }

  // 3. 缓存未命中或已过期，调用API
  console.log(`[Onchain Data] Fetching from Birdeye API for ${contractAddress}`);
  const freshData = await fetchOnchainDataFromBirdeye(contractAddress);

  if (freshData) {
    // 4. 更新缓存
    await upsertOnchainDataCache(contractAddress, {
      holder_count: freshData.holder,
      market_cap: freshData.market_cap,
      price: freshData.price,
      liquidity: freshData.liquidity,
      volume_24h: freshData.volume_24h,
    });

    return {
      holderCount: freshData.holder,
      marketCap: freshData.market_cap,
      price: freshData.price,
      liquidity: freshData.liquidity,
      volume24h: freshData.volume_24h,
    };
  }

  // 5. API调用失败，返回缓存（即使过期）
  if (cache) {
    console.warn(`[Onchain Data] API failed, using stale cache for ${contractAddress}`);
    return {
      holderCount: cache.holder_count,
      marketCap: cache.market_cap,
      price: cache.price,
      liquidity: cache.liquidity,
      volume24h: cache.volume_24h,
    };
  }

  // 6. 无缓存且API失败，返回null
  return null;
}
```

### 5.3 tRPC路由

在 `server/routers.ts` 中添加获取链上数据的接口：

```typescript
import { getOnchainData } from './onchainData';
import { formatMarketCap } from '../shared/utils';

export const appRouter = router({
  // ... 其他路由

  divination: router({
    // ... 其他占卜相关接口

    /**
     * 获取代币链上数据
     */
    getOnchainData: publicProcedure
      .input(z.object({ contractAddress: z.string() }))
      .query(async ({ input }) => {
        const data = await getOnchainData(input.contractAddress);
        
        if (!data) {
          return {
            holderCount: null,
            marketCap: null,
            marketCapFormatted: null,
          };
        }

        return {
          holderCount: Math.floor(data.holderCount), // 取整
          marketCap: data.marketCap,
          marketCapFormatted: formatMarketCap(data.marketCap), // 格式化
        };
      }),
  }),
});
```

---

## 六、前端集成

### 6.1 ReportDialogV2组件修改

在 `client/src/components/ReportDialogV2.tsx` 中集成链上数据：

```typescript
import { trpc } from '@/lib/trpc';

export default function ReportDialogV2({ token, ... }: Props) {
  // 获取链上数据
  const { data: onchainData, isLoading: onchainLoading } = 
    trpc.divination.getOnchainData.useQuery({
      contractAddress: token.contract_address,
    });

  return (
    <div className="grid grid-cols-4 gap-3 px-3 py-2 border-t border-white/5 text-[10px]">
      {/* 持币地址数 */}
      <div>
        <div className="text-white/40">持币地址数</div>
        <div className="text-white font-mono">
          {onchainLoading ? (
            <span className="text-white/40">加载中...</span>
          ) : onchainData?.holderCount ? (
            onchainData.holderCount.toLocaleString()
          ) : (
            <span className="text-white/40">暂无数据</span>
          )}
        </div>
      </div>

      {/* 当前市值 */}
      <div>
        <div className="text-white/40">当前市值</div>
        <div className="text-white font-mono">
          {onchainLoading ? (
            <span className="text-white/40">加载中...</span>
          ) : onchainData?.marketCapFormatted ? (
            onchainData.marketCapFormatted
          ) : (
            <span className="text-white/40">暂无数据</span>
          )}
        </div>
      </div>

      {/* 24h走势 */}
      <div className="col-span-2">
        <div className="text-white/40 mb-1">24h走势</div>
        {priceData?.prices && priceData.prices.length > 0 ? (
          <MiniPriceChart prices={priceData.prices} height={60} />
        ) : (
          <div className="flex items-center justify-center h-[60px] text-white/40 text-[9px]">
            加载中...
          </div>
        )}
      </div>
    </div>
  );
}
```

---

## 七、排版对称问题修复

### 7.1 问题诊断

当前"24h走势"区域的排版不对称，主要原因是：

1. **标题高度不一致：** "持币地址数"和"当前市值"的标题只有一行，而"24h走势"标题下方有K线图，导致视觉上不对齐
2. **垂直对齐问题：** K线图的容器没有设置垂直居中对齐

### 7.2 修复方案

**方案A：统一标题高度**

为所有列的标题设置固定高度，确保对齐：

```tsx
<div className="grid grid-cols-4 gap-3 px-3 py-2 border-t border-white/5 text-[10px]">
  <div>
    <div className="text-white/40 h-4 flex items-center">持币地址数</div>
    <div className="text-white font-mono mt-1">1234</div>
  </div>
  <div>
    <div className="text-white/40 h-4 flex items-center">当前市值</div>
    <div className="text-white font-mono mt-1">30.7M</div>
  </div>
  <div className="col-span-2">
    <div className="text-white/40 h-4 flex items-center mb-1">24h走势</div>
    <MiniPriceChart prices={priceData.prices} height={60} />
  </div>
</div>
```

**关键修改：**
- 所有标题添加 `h-4`（固定高度16px）
- 所有标题添加 `flex items-center`（垂直居中）
- 数据值添加 `mt-1`（顶部间距4px）

**方案B：整体垂直居中对齐**

使用flexbox让整个Stats Row的内容垂直居中：

```tsx
<div className="grid grid-cols-4 gap-3 px-3 py-2 border-t border-white/5 text-[10px] items-center">
  {/* items-center 让所有列内容垂直居中 */}
  ...
</div>
```

**推荐方案：** 方案A（统一标题高度），因为更精确控制每个元素的对齐。

---

## 八、实施计划

### 8.1 开发阶段

| 阶段 | 任务 | 预计工时 | 优先级 |
|------|------|---------|--------|
| **阶段一** | 数据库设计和迁移 | 0.5h | P0 |
| | - 创建 `token_onchain_data` 表 | | |
| | - 运行 `pnpm db:push` | | |
| **阶段二** | 后端API开发 | 2h | P0 |
| | - 实现 Birdeye API 集成 | | |
| | - 实现缓存逻辑 | | |
| | - 实现市值格式化函数 | | |
| | - 创建 tRPC 路由 | | |
| | - 编写单元测试 | | |
| **阶段三** | 前端集成 | 1h | P0 |
| | - 修改 ReportDialogV2 组件 | | |
| | - 集成链上数据API | | |
| | - 添加加载状态和错误处理 | | |
| **阶段四** | 排版修复 | 0.5h | P1 |
| | - 修复24h走势对称问题 | | |
| | - 测试验证排版效果 | | |
| **阶段五** | 测试和优化 | 1h | P0 |
| | - 端到端测试 | | |
| | - 性能优化 | | |
| | - 保存 checkpoint | | |

**总计工时：** 约5小时

### 8.2 测试清单

- [ ] 持币地址数显示真实数据（取整）
- [ ] 市值格式化显示（65k、3.5M、500M格式）
- [ ] 数据缓存逻辑正常（24小时TTL）
- [ ] API失败时降级到缓存数据
- [ ] 24h走势排版对称（标题垂直居中）
- [ ] 加载状态显示正常
- [ ] 错误处理正常（API失败时显示"暂无数据"）
- [ ] 单元测试通过

---

## 九、风险评估与应对

### 9.1 潜在风险

| 风险 | 影响 | 概率 | 应对措施 |
|------|------|------|---------|
| **Birdeye API限流** | 数据获取失败 | 中 | 实现缓存机制，降级到DexScreener API |
| **API响应慢** | 用户体验差 | 低 | 设置10秒超时，显示加载状态 |
| **缓存数据过期** | 数据不准确 | 低 | 24小时TTL，用户可手动刷新 |
| **数据库迁移失败** | 功能无法上线 | 低 | 备份数据库，测试环境验证 |

### 9.2 降级策略

1. **API失败降级：** Birdeye API → Solscan API → 缓存数据 → 显示"暂无数据"
2. **缓存失效降级：** 即使缓存过期，API失败时仍返回缓存数据（标注"数据可能过期"）
3. **格式化失败降级：** 如果市值格式化函数出错，显示原始数字

---

## 十、总结

本技术方案详细描述了LuckyScan项目中集成Solana链上数据的完整流程，包括API选型、数据库设计、后端实现、前端集成和排版修复。通过实施本方案，可以实现以下目标：

1. **数据真实性：** 从Birdeye API获取真实的持币地址数和市值数据
2. **用户体验：** 使用K/M/B单位格式化市值，提升可读性
3. **性能优化：** 实现24小时缓存机制，减少API调用频率
4. **视觉一致性：** 修复24h走势排版对称问题，确保界面美观

预计总开发工时约5小时，包括数据库设计、后端开发、前端集成、排版修复和测试验证。

---

**文档结束**
