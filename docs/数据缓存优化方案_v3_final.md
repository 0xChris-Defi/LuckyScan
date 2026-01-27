# Luckyscan 数据缓存优化方案 v3.0 (Final)

## 一、需求概述

### 1.1 核心需求
- **占卜数据永久缓存**：同一CA的占卜结果永久存储，所有用户共享，以第一次占卜为准
- **K线数据缓存**：价格历史数据缓存24小时，用户主动查询时才更新
- **首页热门代币价格缓存**：使用缓存数据，仅在有用户分析查询时才更新
- **历史记录对比分析**：保留多选对比和雷达图功能，去掉折线图
- **按需更新策略**：不使用轮询，仅在用户主动点击分析时才请求API
- **查询次数统计**：记录每个CA的查询次数（类似PV），在分析报告顶部展示

### 1.2 优化目标
1. **极速响应**：已分析代币秒开，缓存命中率90%+
2. **减少API依赖**：降低DexScreener调用频率，提高稳定性
3. **按需加载**：用户不操作则不请求，节省资源
4. **降低成本**：减少80%+ API调用，节省配额
5. **数据统计**：准确记录每个代币的查询热度

### 1.3 确认的设计决策
- ✅ **占卜结果**：永久缓存，不更新（基于时间戳，结果唯一）
- ✅ **价格数据**：24小时缓存，用户主动查询时才更新
- ✅ **用户模式**：全局缓存，所有用户共享同一份占卜结果
- ✅ **更新方式**：按需更新，不使用轮询或WebSocket
- ✅ **UI标识**：显示缓存数据标识和时间戳
- ✅ **历史记录**：保留对比分析和雷达图，去掉折线图
- ✅ **首页热门代币**：使用缓存价格，仅在有用户分析时才更新
- ✅ **查询次数统计**：每次查询+1，类似PV统计，在报告顶部展示

---

## 二、数据库结构设计

### 2.1 占卜结果表（divination_cache）

**表名**：`divination_cache`（全局缓存表）

**字段设计**：

| 字段名 | 类型 | 说明 | 索引 |
|--------|------|------|------|
| `id` | INT | 主键，自增 | PRIMARY |
| `contract_address` | VARCHAR(255) | 代币合约地址（唯一） | UNIQUE |
| `token_symbol` | VARCHAR(50) | 代币符号 | - |
| `token_name` | VARCHAR(255) | 代币名称 | - |
| `liuyao_data` | JSON | 六爻完整数据 | - |
| `meihua_data` | JSON | 梅花易数完整数据 | - |
| `tarot_data` | JSON | 塔罗牌完整数据 | - |
| `dice_data` | JSON | 占星骰子完整数据 | - |
| `liuyao_score` | INT | 六爻评分（0-100） | - |
| `meihua_score` | INT | 梅花评分（0-100） | - |
| `tarot_score` | INT | 塔罗评分（0-100） | - |
| `dice_score` | INT | 骰子评分（0-100） | - |
| `final_score` | INT | 最终加权评分（0-100） | INDEX |
| `rating` | VARCHAR(20) | 评级（大吉/吉/中平/凶/大凶） | INDEX |
| `query_count` | INT | 查询次数（类似PV统计） | INDEX |
| `created_at` | TIMESTAMP | 首次占卜时间（永久不变） | INDEX |

**关键设计点**：
- `contract_address` 设为 UNIQUE，确保每个CA只有一份占卜结果
- `query_count` 记录该CA被查询的总次数，每次查询+1
- 无 `user_id` 字段，所有用户共享
- 无 `updated_at` 和 `expires_at`，数据永久有效
- JSON字段存储完整卦象数据，便于前端直接渲染

### 2.2 价格缓存表（price_cache）

**表名**：`price_cache`

**字段设计**：

| 字段名 | 类型 | 说明 | 索引 |
|--------|------|------|------|
| `id` | INT | 主键，自增 | PRIMARY |
| `contract_address` | VARCHAR(255) | 代币合约地址（唯一） | UNIQUE |
| `current_price` | DECIMAL(20,10) | 当前价格（USD） | - |
| `price_change_24h` | DECIMAL(10,2) | 24小时涨跌幅（%） | - |
| `price_history` | JSON | 24小时价格历史数据 | - |
| `volume_24h` | DECIMAL(20,2) | 24小时交易量 | - |
| `market_cap` | DECIMAL(20,2) | 市值 | - |
| `liquidity` | DECIMAL(20,2) | 流动性 | - |
| `data_source` | VARCHAR(50) | 数据来源（DexScreener） | - |
| `created_at` | TIMESTAMP | 创建时间 | - |
| `updated_at` | TIMESTAMP | 最后更新时间 | INDEX |
| `expires_at` | TIMESTAMP | 过期时间（24小时后） | INDEX |

**关键设计点**：
- `expires_at` 设为 `updated_at + 24小时`
- 过期后不自动更新，仅在用户主动查询时更新
- 首页热门代币使用缓存数据，即使过期也不主动更新

### 2.3 历史记录表（history）- 保持现有结构

**表名**：`history`

**保留字段**：

| 字段名 | 类型 | 说明 |
|--------|------|------|
| `id` | INT | 主键 |
| `user_id` | INT | 用户ID |
| `contract_address` | VARCHAR(255) | 代币合约地址 |
| `token_symbol` | VARCHAR(50) | 代币符号 |
| `token_name` | VARCHAR(255) | 代币名称 |
| `final_score` | INT | 最终评分 |
| `rating` | VARCHAR(20) | 评级 |
| `created_at` | TIMESTAMP | 查询时间 |

**功能调整**：
- ✅ 保留：基础列表展示
- ✅ 保留：搜索、筛选、排序
- ✅ 保留：单个删除、批量删除
- ✅ 保留：点击查看完整报告
- ✅ 保留：多选对比分析
- ✅ 保留：雷达图（四维评分对比）
- ❌ 去掉：折线图（历史评分趋势）

---

## 三、业务流程设计

### 3.1 占卜分析流程（核心优化）

```
用户输入CA并点击"分析"按钮
    ↓
1. 查询 divination_cache 表
    ↓
是否存在？
    ├─ 是 → 立即返回缓存数据（<50ms）
    │       ↓
    │       更新 query_count += 1（查询次数+1）
    │       ↓
    │       查询 price_cache 表
    │       ↓
    │       是否存在且未过期（24小时内）？
    │       ├─ 是 → 直接使用缓存价格数据
    │       └─ 否 → 调用 DexScreener API 获取最新价格
    │               ↓
    │               更新 price_cache 表
    │
    └─ 否 → 生成新的占卜数据（2-3秒）
            ↓
            保存到 divination_cache（永久）
            ↓
            初始化 query_count = 1
            ↓
            调用 DexScreener API 获取价格数据
            ↓
            保存到 price_cache（24小时有效）
            ↓
            如果用户已登录，保存到 history
            ↓
            返回完整结果
```

**关键优化点**：
- **缓存命中**：直接从数据库读取，无需调用占卜算法
- **永久缓存**：同一CA永远返回首次占卜结果
- **查询次数统计**：每次查询时 `query_count += 1`，类似PV统计
- **按需更新**：仅在用户主动点击分析时才更新价格数据
- **分离存储**：`divination_cache`（全局）+ `history`（个人记录）

### 3.2 查询次数统计逻辑（新增）

**统计规则**：
- 1个用户查询1次 → `query_count += 1`
- 1个用户查询5次 → `query_count += 5`
- 5个用户各查询1次 → `query_count += 5`
- 类似网站的PV（Page View）统计，不去重

**实现方式**：
```sql
-- 每次查询时执行
UPDATE divination_cache 
SET query_count = query_count + 1 
WHERE contract_address = ?
```

**展示位置**：
- 分析报告顶部显示："🔥 已被查询 1,234 次"
- 首页热门代币按 `query_count` 排序（一周内）

### 3.3 首页热门代币价格展示流程

```
用户访问首页
    ↓
1. 查询 divination_cache（按 query_count 排序，取前10个）
    ↓
2. 批量查询 price_cache 表
    ↓
对于每个热门代币：
    是否存在缓存？
    ├─ 是 → 直接使用缓存数据（即使过期也使用）
    │       ↓
    │       显示价格、涨跌幅、迷你图表
    │       ↓
    │       显示缓存时间标识："2小时前"
    │       ↓
    │       显示查询次数："🔥 1,234次"
    │
    └─ 否 → 显示"暂无价格数据"
            ↓
            显示查询次数："🔥 1,234次"
            ↓
            用户点击该代币分析时才会获取价格
```

**关键优化点**：
- **完全使用缓存**：首页不主动调用API，仅展示缓存数据
- **即使过期也展示**：过期的价格数据仍然有参考价值
- **被动更新**：仅在有用户点击分析该代币时，才会更新价格缓存
- **降低负载**：首页加载时不产生任何API调用
- **热度排序**：按 `query_count` 排序，展示最热门的代币

### 3.4 占卜报告K线图展示流程

```
用户打开占卜报告
    ↓
从 divination_cache 获取占卜数据（已缓存）
    ↓
显示查询次数："🔥 已被查询 1,234 次"
    ↓
从 price_cache 获取价格数据
    ↓
是否存在？
    ├─ 是 → 直接展示K线图
    │       ↓
    │       显示缓存时间标识
    │       ↓
    │       不做任何后台更新
    │
    └─ 否 → 显示"暂无价格数据"
            ↓
            （理论上不会出现，因为分析时已获取）
```

**关键优化点**：
- **不使用轮询**：打开报告后不做任何后台更新
- **静态展示**：展示的是分析时刻的价格数据
- **明确标识**：告知用户数据的时间点
- **查询次数展示**：在报告顶部显示该代币的总查询次数

### 3.5 历史记录对比分析流程（保留）

```
用户在历史记录页面
    ↓
点击"批量管理"按钮
    ↓
选择2-5个代币（复选框）
    ↓
点击"对比分析"按钮
    ↓
从 divination_cache 读取各代币的完整数据
    ↓
展示对比界面：
    ├─ 雷达图：四维评分对比（六爻、梅花、塔罗、骰子）
    ├─ 对比表格：详细评分和评级
    ├─ 基础信息：代币名称、符号、最终评分
    └─ 查询次数：每个代币的 query_count
```

**功能调整**：
- ✅ 保留雷达图
- ✅ 保留对比表格
- ✅ 新增：显示每个代币的查询次数
- ❌ 去掉折线图（原本展示同一代币的历史评分趋势）
- 原因：占卜结果永久缓存，同一代币只有一个评分，无历史趋势

---

## 四、API接口设计

### 4.1 占卜分析接口（核心修改）

**接口**：`divination.analyze`

**输入**：
```typescript
{
  contractAddress: string;
}
```

**输出**：
```typescript
{
  success: boolean;
  data: {
    // 代币基础信息
    tokenInfo: {
      symbol: string;
      name: string;
      contractAddress: string;
    },
    
    // 占卜数据
    liuyao: { /* 完整六爻数据 */ },
    meihua: { /* 完整梅花数据 */ },
    tarot: { /* 完整塔罗数据 */ },
    dice: { /* 完整骰子数据 */ },
    
    // 评分
    scores: {
      liuyao: number,
      meihua: number,
      tarot: number,
      dice: number,
      final: number
    },
    rating: string, // "大吉" | "吉" | "中平" | "凶" | "大凶"
    
    // 查询次数（新增）
    queryCount: number, // 该CA被查询的总次数
    
    // 价格数据
    priceData: {
      currentPrice: number,
      priceChange24h: number,
      priceHistory: {
        prices: [[timestamp, price], ...],
        high: number,
        low: number
      },
      volume24h: number,
      marketCap: number,
      liquidity: number,
      fromCache: boolean,
      cachedAt: number,
      dataAge: string
    },
    
    // 元数据
    fromCache: boolean, // 占卜数据是否来自缓存
    cachedAt: number, // 首次占卜时间戳
  }
}
```

**后端逻辑**：

```typescript
async analyze(contractAddress: string, userId?: number) {
  // 1. 查询占卜缓存
  const divinationCache = await db.query(
    'SELECT * FROM divination_cache WHERE contract_address = ?',
    [contractAddress]
  );
  
  let divinationData;
  let isNewDivination = false;
  
  if (divinationCache) {
    // 占卜缓存命中，更新查询次数
    await db.query(
      'UPDATE divination_cache SET query_count = query_count + 1 WHERE contract_address = ?',
      [contractAddress]
    );
    
    divinationData = {
      ...divinationCache,
      queryCount: divinationCache.query_count + 1, // 返回更新后的次数
      fromCache: true,
      cachedAt: divinationCache.created_at
    };
  } else {
    // 占卜缓存未命中，生成新数据
    isNewDivination = true;
    const liuyao = generateLiuyao(contractAddress);
    const meihua = generateMeihua(contractAddress);
    const tarot = generateTarot(contractAddress);
    const dice = generateDice(contractAddress);
    
    const scores = calculateScores(liuyao, meihua, tarot, dice);
    const rating = getRating(scores.final);
    
    // 保存到全局缓存，初始化 query_count = 1
    await db.insert('divination_cache', {
      contract_address: contractAddress,
      token_symbol: tokenInfo.symbol,
      token_name: tokenInfo.name,
      liuyao_data: JSON.stringify(liuyao),
      meihua_data: JSON.stringify(meihua),
      tarot_data: JSON.stringify(tarot),
      dice_data: JSON.stringify(dice),
      liuyao_score: scores.liuyao,
      meihua_score: scores.meihua,
      tarot_score: scores.tarot,
      dice_score: scores.dice,
      final_score: scores.final,
      rating: rating,
      query_count: 1, // 初始化为1
      created_at: Date.now()
    });
    
    divinationData = {
      tokenInfo,
      liuyao,
      meihua,
      tarot,
      dice,
      scores,
      rating,
      queryCount: 1, // 首次查询
      fromCache: false,
      cachedAt: Date.now()
    };
  }
  
  // 2. 查询价格缓存
  const priceCache = await db.query(
    'SELECT * FROM price_cache WHERE contract_address = ?',
    [contractAddress]
  );
  
  const now = Date.now();
  const isPriceExpired = priceCache && priceCache.expires_at < now;
  
  let priceData;
  
  if (priceCache && !isPriceExpired) {
    // 价格缓存有效，直接使用
    priceData = {
      ...priceCache,
      fromCache: true,
      cachedAt: priceCache.updated_at,
      dataAge: formatTimeAgo(priceCache.updated_at)
    };
  } else {
    // 价格缓存过期或不存在，调用API
    try {
      const apiData = await fetchFromDexScreener(contractAddress);
      
      // 保存/更新价格缓存
      await db.upsert('price_cache', {
        contract_address: contractAddress,
        current_price: apiData.price,
        price_change_24h: apiData.priceChange24h,
        price_history: JSON.stringify(apiData.priceHistory),
        volume_24h: apiData.volume24h,
        market_cap: apiData.marketCap,
        liquidity: apiData.liquidity,
        data_source: 'DexScreener',
        updated_at: now,
        expires_at: now + 24 * 60 * 60 * 1000 // 24小时后过期
      });
      
      priceData = {
        ...apiData,
        fromCache: false,
        cachedAt: now,
        dataAge: '刚刚'
      };
    } catch (error) {
      // API失败，降级使用过期缓存
      if (priceCache) {
        priceData = {
          ...priceCache,
          fromCache: true,
          cachedAt: priceCache.updated_at,
          dataAge: formatTimeAgo(priceCache.updated_at),
          warning: 'API暂时不可用，展示历史数据'
        };
      } else {
        priceData = null; // 无缓存且API失败
      }
    }
  }
  
  // 3. 如果用户已登录且是新占卜，保存到个人历史记录
  if (userId && isNewDivination) {
    await db.insert('history', {
      user_id: userId,
      contract_address: contractAddress,
      token_symbol: divinationData.tokenInfo.symbol,
      token_name: divinationData.tokenInfo.name,
      final_score: divinationData.scores.final,
      rating: divinationData.rating,
      created_at: now
    });
  }
  
  return {
    success: true,
    data: {
      ...divinationData,
      priceData
    }
  };
}
```

### 4.2 首页热门代币接口（修改）

**接口**：`home.getHotTokens`

**输入**：无

**输出**：
```typescript
{
  success: boolean;
  data: [
    {
      contractAddress: string,
      tokenSymbol: string,
      tokenName: string,
      queryCount: number, // 总查询次数（新增）
      
      // 价格数据（来自缓存）
      priceData: {
        currentPrice: number,
        priceChange24h: number,
        priceHistory: {
          prices: [[timestamp, price], ...],
          high: number,
          low: number
        },
        fromCache: boolean,
        cachedAt: number,
        dataAge: string, // "2小时前"
      } | null // 如果没有缓存则为null
    },
    ...
  ]
}
```

**后端逻辑**：

```typescript
async getHotTokens() {
  // 1. 从 divination_cache 查询 query_count 最高的代币（前10个）
  const hotTokens = await db.query(`
    SELECT 
      contract_address,
      token_symbol,
      token_name,
      query_count
    FROM divination_cache
    WHERE created_at > DATE_SUB(NOW(), INTERVAL 7 DAY)
    ORDER BY query_count DESC
    LIMIT 10
  `);
  
  // 2. 批量查询价格缓存（即使过期也返回）
  const result = await Promise.all(
    hotTokens.map(async (token) => {
      const priceCache = await db.query(
        'SELECT * FROM price_cache WHERE contract_address = ?',
        [token.contract_address]
      );
      
      return {
        contractAddress: token.contract_address,
        tokenSymbol: token.token_symbol,
        tokenName: token.token_name,
        queryCount: token.query_count, // 返回查询次数
        priceData: priceCache ? {
          currentPrice: priceCache.current_price,
          priceChange24h: priceCache.price_change_24h,
          priceHistory: JSON.parse(priceCache.price_history),
          fromCache: true,
          cachedAt: priceCache.updated_at,
          dataAge: formatTimeAgo(priceCache.updated_at)
        } : null
      };
    })
  );
  
  return {
    success: true,
    data: result
  };
}
```

**关键点**：
- 不调用任何API，完全使用缓存数据
- 按 `query_count` 排序，展示最热门的代币
- 返回每个代币的查询次数
- 即使价格缓存过期，也直接返回
- 如果没有价格缓存，返回null，前端显示"暂无价格数据"

### 4.3 历史记录对比分析接口（保留）

**接口**：`history.compareTokens`

**输入**：
```typescript
{
  contractAddresses: string[]; // 2-5个代币地址
}
```

**输出**：
```typescript
{
  success: boolean;
  data: [
    {
      contractAddress: string,
      tokenSymbol: string,
      tokenName: string,
      scores: {
        liuyao: number,
        meihua: number,
        tarot: number,
        dice: number,
        final: number
      },
      rating: string,
      queryCount: number // 查询次数（新增）
    },
    ...
  ]
}
```

**后端逻辑**：

```typescript
async compareTokens(contractAddresses: string[]) {
  // 从 divination_cache 批量查询
  const results = await db.query(`
    SELECT 
      contract_address,
      token_symbol,
      token_name,
      liuyao_score,
      meihua_score,
      tarot_score,
      dice_score,
      final_score,
      rating,
      query_count
    FROM divination_cache
    WHERE contract_address IN (?)
  `, [contractAddresses]);
  
  return {
    success: true,
    data: results.map(r => ({
      contractAddress: r.contract_address,
      tokenSymbol: r.token_symbol,
      tokenName: r.token_name,
      scores: {
        liuyao: r.liuyao_score,
        meihua: r.meihua_score,
        tarot: r.tarot_score,
        dice: r.dice_score,
        final: r.final_score
      },
      rating: r.rating,
      queryCount: r.query_count // 返回查询次数
    }))
  };
}
```

---

## 五、前端实现方案

### 5.1 占卜报告展示逻辑（添加查询次数）

```typescript
// ReportDialogV2.tsx

const [reportData, setReportData] = useState(null);
const [loading, setLoading] = useState(true);

useEffect(() => {
  async function loadData() {
    setLoading(true);
    
    // 调用分析接口（包含占卜数据、价格数据、查询次数）
    const result = await trpc.divination.analyze.query({
      contractAddress: ca
    });
    
    setReportData(result.data);
    setLoading(false);
  }
  
  loadData();
}, [ca]);

// 不需要轮询，不需要后台更新
```

**UI展示**：

```jsx
{/* 报告顶部：查询次数 */}
<div className="flex items-center justify-between mb-6">
  <div className="flex items-center gap-4">
    {/* 占卜数据缓存标识 */}
    {reportData?.fromCache && (
      <Badge variant="secondary" className="text-xs">
        📦 历史占卜结果 · {formatDate(reportData.cachedAt)}
      </Badge>
    )}
    
    {/* 价格数据缓存标识 */}
    {reportData?.priceData?.fromCache && (
      <Badge variant="outline" className="text-xs">
        📊 价格数据 · {reportData.priceData.dataAge}
      </Badge>
    )}
  </div>
  
  {/* 查询次数（右侧） */}
  <div className="flex items-center gap-2 text-sm">
    <span className="text-muted-foreground">查询次数</span>
    <Badge variant="default" className="text-base font-bold">
      🔥 {reportData?.queryCount.toLocaleString()}
    </Badge>
  </div>
</div>

{/* K线图 */}
{reportData?.priceData ? (
  <PriceChart data={reportData.priceData.priceHistory} />
) : (
  <div className="text-muted-foreground">暂无价格数据</div>
)}
```

### 5.2 首页热门代币展示逻辑（添加查询次数）

```typescript
// Home.tsx

const { data: hotTokens } = trpc.home.getHotTokens.useQuery();

return (
  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
    {hotTokens?.map(token => (
      <div
        key={token.contractAddress}
        className="card-glow p-4 cursor-pointer hover:shadow-lg transition-all"
        onClick={() => handleAnalyze(token.contractAddress)}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-lg font-bold">{token.tokenSymbol}</span>
          {/* 查询次数标识 */}
          <Badge variant="secondary" className="text-xs">
            🔥 {token.queryCount}
          </Badge>
        </div>
        
        {token.priceData ? (
          <>
            {/* 迷你价格图表 */}
            <MiniPriceChart data={token.priceData.priceHistory} />
            
            {/* 价格信息 */}
            <div className="flex items-center justify-between mt-2">
              <span className="text-sm">
                ${token.priceData.currentPrice.toFixed(6)}
              </span>
              <span className={token.priceData.priceChange24h >= 0 ? 'text-green-400' : 'text-red-400'}>
                {token.priceData.priceChange24h >= 0 ? '+' : ''}
                {token.priceData.priceChange24h.toFixed(2)}%
              </span>
            </div>
            
            {/* 缓存时间标识 */}
            <div className="text-xs text-muted-foreground mt-1">
              {token.priceData.dataAge}
            </div>
          </>
        ) : (
          <div className="text-xs text-muted-foreground">
            暂无价格数据
          </div>
        )}
      </div>
    ))}
  </div>
);
```

### 5.3 历史记录对比分析（保留雷达图，添加查询次数）

```typescript
// History.tsx

const [selectedTokens, setSelectedTokens] = useState<string[]>([]);
const [compareMode, setCompareMode] = useState(false);

// 点击"对比分析"按钮
async function handleCompare() {
  if (selectedTokens.length < 2 || selectedTokens.length > 5) {
    toast.error('请选择2-5个代币进行对比');
    return;
  }
  
  const result = await trpc.history.compareTokens.query({
    contractAddresses: selectedTokens
  });
  
  setCompareData(result.data);
  setCompareMode(true);
}

// 对比界面
{compareMode && (
  <div className="space-y-6">
    {/* 雷达图：四维评分对比 */}
    <div className="card-glow p-6">
      <h3 className="text-lg font-bold mb-4">四维评分对比</h3>
      <ResponsiveContainer width="100%" height={400}>
        <RadarChart data={radarData}>
          <PolarGrid />
          <PolarAngleAxis dataKey="dimension" />
          <PolarRadiusAxis domain={[0, 100]} />
          {compareData.map((token, index) => (
            <Radar
              key={token.contractAddress}
              name={token.tokenSymbol}
              dataKey={`score${index}`}
              stroke={colors[index]}
              fill={colors[index]}
              fillOpacity={0.3}
            />
          ))}
          <Legend />
        </RadarChart>
      </ResponsiveContainer>
    </div>
    
    {/* 对比表格（添加查询次数列） */}
    <div className="card-glow p-6">
      <h3 className="text-lg font-bold mb-4">详细对比</h3>
      <table className="w-full">
        <thead>
          <tr>
            <th>代币</th>
            <th>六爻</th>
            <th>梅花</th>
            <th>塔罗</th>
            <th>骰子</th>
            <th>综合评分</th>
            <th>评级</th>
            <th>查询次数</th>
          </tr>
        </thead>
        <tbody>
          {compareData.map(token => (
            <tr key={token.contractAddress}>
              <td className="font-bold">{token.tokenSymbol}</td>
              <td>{token.scores.liuyao}</td>
              <td>{token.scores.meihua}</td>
              <td>{token.scores.tarot}</td>
              <td>{token.scores.dice}</td>
              <td className="font-bold text-lg">{token.scores.final}</td>
              <td>
                <Badge variant={getRatingVariant(token.rating)}>
                  {token.rating}
                </Badge>
              </td>
              <td>
                <Badge variant="secondary">
                  🔥 {token.queryCount.toLocaleString()}
                </Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
)}
```

**去掉的部分**：
- ❌ 折线图（`LineChart`）：原本展示同一代币的历史评分趋势
- 原因：占卜结果永久缓存，同一代币只有一个评分，无历史趋势可展示

---

## 六、数据库迁移脚本

### 6.1 创建占卜缓存表（添加 query_count 字段）

```sql
CREATE TABLE IF NOT EXISTS divination_cache (
  id INT AUTO_INCREMENT PRIMARY KEY,
  contract_address VARCHAR(255) NOT NULL UNIQUE,
  token_symbol VARCHAR(50),
  token_name VARCHAR(255),
  
  liuyao_data JSON,
  meihua_data JSON,
  tarot_data JSON,
  dice_data JSON,
  
  liuyao_score INT,
  meihua_score INT,
  tarot_score INT,
  dice_score INT,
  final_score INT,
  rating VARCHAR(20),
  
  query_count INT DEFAULT 1 COMMENT '查询次数（类似PV统计）',
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_score (final_score),
  INDEX idx_rating (rating),
  INDEX idx_created (created_at),
  INDEX idx_query_count (query_count)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='全局占卜结果缓存表（永久）';
```

### 6.2 创建价格缓存表

```sql
CREATE TABLE IF NOT EXISTS price_cache (
  id INT AUTO_INCREMENT PRIMARY KEY,
  contract_address VARCHAR(255) NOT NULL UNIQUE,
  
  current_price DECIMAL(20,10),
  price_change_24h DECIMAL(10,2),
  price_history JSON,
  volume_24h DECIMAL(20,2),
  market_cap DECIMAL(20,2),
  liquidity DECIMAL(20,2),
  data_source VARCHAR(50),
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  expires_at TIMESTAMP,
  
  INDEX idx_updated (updated_at),
  INDEX idx_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='价格数据缓存表（24小时）';
```

### 6.3 历史记录表（保持现有结构）

```sql
-- 无需修改，保持现有 history 表结构
```

---

## 七、性能优化与监控

### 7.1 预期性能提升

**优化前**：
- 首次查询：2-3秒（占卜算法 + API调用）
- 重复查询：2-3秒（每次都重新计算）
- 首页热门代币：每次加载调用10次API（1-2秒）
- API调用：频繁且不可控

**优化后**：
- 首次查询：2-3秒（与之前相同）
- 重复查询：50-100ms（数据库读取 + query_count更新）
- 首页热门代币：0次API调用（<50ms）
- API调用：减少85%+（仅在用户主动分析时调用）

**缓存命中率预估**：
- 热门代币（前20）：98%+ 命中率
- 一般代币：70-80% 命中率
- 总体：80-90% 命中率

### 7.2 查询次数统计的性能影响

**每次查询的额外操作**：
```sql
UPDATE divination_cache 
SET query_count = query_count + 1 
WHERE contract_address = ?
```

**性能影响**：
- 单次UPDATE操作：<5ms
- 对整体响应时间影响：可忽略不计
- 索引优化：在 `contract_address` 上已有UNIQUE索引，查询速度极快

### 7.3 API调用量对比

**假设场景**：100个用户，每人查询10个代币

**优化前**：
- 占卜API调用：1000次
- 价格API调用：1000次
- 首页热门代币：100次 × 10个 = 1000次
- **总计**：3000次

**优化后**：
- 占卜API调用：0次（使用缓存）
- 价格API调用：100次（假设10%需要更新）
- 首页热门代币：0次（完全使用缓存）
- **总计**：100次

**减少**：96.7%

### 7.4 定期清理任务

```typescript
// 每天凌晨3点清理过期价格缓存
cron.schedule('0 3 * * *', async () => {
  const deleted = await db.query(
    'DELETE FROM price_cache WHERE expires_at < NOW() AND updated_at < DATE_SUB(NOW(), INTERVAL 7 DAY)'
  );
  console.log(`清理过期价格缓存：${deleted.affectedRows} 条`);
});

// 占卜缓存永久保留，不清理
// 如果需要清理冷门代币（可选）：
cron.schedule('0 4 * * 0', async () => {
  // 每周日凌晨4点，清理6个月未被查询的占卜缓存
  const deleted = await db.query(`
    DELETE FROM divination_cache
    WHERE query_count = 1 
    AND created_at < DATE_SUB(NOW(), INTERVAL 6 MONTH)
  `);
  console.log(`清理冷门占卜缓存：${deleted.affectedRows} 条`);
});
```

---

## 八、实施计划

### 阶段一：数据库设计（1小时）
- [ ] 创建 `divination_cache` 表（添加 `query_count` 字段）
- [ ] 创建 `price_cache` 表
- [ ] 添加必要的索引（包括 `query_count` 索引）
- [ ] 测试数据库连接和查询性能

### 阶段二：后端API改造（4-5小时）
- [ ] 修改 `divination.analyze` 接口
  - [ ] 实现占卜结果缓存查询和保存
  - [ ] 实现 `query_count` 自增逻辑
  - [ ] 实现价格数据缓存查询和更新
  - [ ] 实现降级策略（API失败时使用过期缓存）
- [ ] 修改 `home.getHotTokens` 接口
  - [ ] 按 `query_count` 排序
  - [ ] 实现完全基于缓存的价格数据查询
  - [ ] 返回查询次数
- [ ] 修改 `history.compareTokens` 接口
  - [ ] 从 `divination_cache` 批量查询数据
  - [ ] 返回查询次数
- [ ] 添加定时清理任务
- [ ] 编写单元测试

### 阶段三：前端UI优化（2-3小时）
- [ ] 修改 `ReportDialogV2.tsx`
  - [ ] 在报告顶部显示查询次数
  - [ ] 添加缓存标识UI
  - [ ] 简化数据加载逻辑（去掉轮询）
- [ ] 修改 `Home.tsx`
  - [ ] 展示热门代币的查询次数
  - [ ] 展示缓存价格数据
  - [ ] 处理无价格数据的情况
  - [ ] 添加缓存时间标识
- [ ] 修改 `History.tsx`
  - [ ] 保留雷达图
  - [ ] 去掉折线图
  - [ ] 在对比表格中添加查询次数列
- [ ] 优化加载状态和错误处理

### 阶段四：测试验证（1-2小时）
- [ ] 测试占卜缓存命中和未命中场景
- [ ] 测试 `query_count` 自增逻辑
- [ ] 测试价格缓存过期和更新逻辑
- [ ] 测试首页热门代币展示（按查询次数排序）
- [ ] 测试历史记录对比分析（雷达图 + 查询次数）
- [ ] 测试API失败时的降级策略
- [ ] 性能测试：对比优化前后的响应时间
- [ ] 移动端适配测试

**总计**：8-11小时

---

## 九、风险和注意事项

### 9.1 查询次数统计的准确性
- **风险**：高并发场景下，`query_count` 自增可能存在竞争条件
- **解决**：使用 `UPDATE ... SET query_count = query_count + 1` 原子操作，数据库层面保证准确性
- **备选方案**：如果需要更精确的统计，可以使用Redis计数器

### 9.2 首页价格数据可能过时
- **风险**：首页热门代币的价格可能是几天前的数据
- **解决**：在UI上明确标识数据时间（"2天前"），让用户知道数据的新鲜度
- **备选方案**：如果用户反馈数据太旧，可以添加"刷新"按钮，点击后调用API更新

### 9.3 占卜结果的唯一性
- **风险**：用户可能期望每次占卜都有不同结果
- **解决**：在UI上明确标识"历史占卜结果"，说明同一代币的占卜结果是固定的
- **备选方案**：添加"重新占卜"按钮（需付费或有次数限制）

### 9.4 价格数据的时效性
- **风险**：24小时缓存可能导致价格数据不够实时
- **解决**：用户主动点击分析时会更新价格，满足大部分场景
- **备选方案**：如果用户强烈要求实时数据，可以缩短缓存时间为6-12小时

### 9.5 存储空间
- **风险**：JSON字段占用空间较大
- **预估**：每条占卜记录约5-10KB，10万条记录约500MB-1GB
- **解决**：定期清理冷门代币数据（如6个月未查询且 `query_count = 1` 的记录）

### 9.6 对比分析的数据来源
- **风险**：对比分析时，如果某个代币没有占卜缓存，会导致对比失败
- **解决**：在选择代币时，只允许选择已有占卜缓存的代币
- **实现**：前端过滤掉未分析过的代币

---

## 十、总结

### 10.1 核心优化点

✅ **占卜数据永久缓存**：同一CA只占卜一次，结果永久有效  
✅ **价格数据24小时缓存**：用户主动分析时才更新  
✅ **首页完全使用缓存**：0次API调用，极速加载  
✅ **按需更新策略**：不使用轮询，仅在用户点击时更新  
✅ **保留对比分析和雷达图**：去掉折线图，保留有价值的功能  
✅ **查询次数统计**：类似PV统计，展示代币热度  

### 10.2 预期效果

| 指标 | 优化前 | 优化后 | 提升 |
|------|--------|--------|------|
| 重复查询响应时间 | 2-3秒 | 50-100ms | **95%↓** |
| 首页加载时间 | 1-2秒 | <50ms | **97%↓** |
| API调用次数 | 100% | 10-15% | **85-90%↓** |
| 用户体验评分 | 3/5 | 4.5/5 | **50%↑** |

### 10.3 关键设计决策

1. **不使用轮询**：避免不必要的后台请求，节省资源
2. **首页完全缓存**：即使数据过期也展示，用户点击时才更新
3. **保留雷达图**：有价值的对比分析功能，提升用户体验
4. **去掉折线图**：占卜结果永久缓存，无历史趋势可展示
5. **查询次数统计**：展示代币热度，帮助用户发现热门代币

### 10.4 查询次数统计的价值

1. **展示代币热度**：用户可以看到哪些代币最受关注
2. **热门排序依据**：首页热门代币按查询次数排序
3. **数据分析**：后台可以分析用户行为和代币热度趋势
4. **社交证明**：高查询次数的代币更容易获得用户信任

### 10.5 后续优化方向

1. **Redis缓存层**：在数据库前再加一层Redis，进一步提升速度
2. **CDN加速**：静态资源使用CDN，减少加载时间
3. **智能缓存预热**：预先缓存热门代币数据
4. **付费重新占卜**：为想要重新占卜的用户提供付费选项
5. **查询次数排行榜**：展示全站查询次数最多的代币TOP100

---

## 附录：FAQ

**Q1：查询次数是如何统计的？**  
A：类似网站的PV（Page View）统计，每次用户查询该代币时 `query_count += 1`，不去重。1个用户查询5次加5，5个用户各查询1次加5。

**Q2：查询次数会影响占卜结果吗？**  
A：不会。占卜结果永久缓存，查询次数只是统计数据，不影响卦象和评分。

**Q3：为什么首页热门代币不实时更新价格？**  
A：实时更新会产生大量API调用，增加成本和服务器负载。使用缓存数据可以极速加载首页，用户点击分析时会获取最新价格。

**Q4：如果首页价格数据是几天前的怎么办？**  
A：会在UI上显示数据时间（"2天前"），让用户知道数据的新鲜度。如果用户反馈数据太旧，可以添加"刷新"按钮。

**Q5：为什么不使用轮询自动更新价格？**  
A：轮询会产生大量不必要的API调用，增加成本。按需更新策略更高效，用户主动查询时才更新。

**Q6：历史记录的折线图为什么要去掉？**  
A：占卜结果永久缓存，同一代币只有一个评分，无历史趋势可展示。折线图失去了意义。

**Q7：如果用户想重新占卜怎么办？**  
A：可以在UI上添加"重新占卜"按钮，但需要明确标识为"新的占卜"，并可能需要付费或有次数限制。

**Q8：对比分析时，如果某个代币没有占卜缓存怎么办？**  
A：前端会过滤掉未分析过的代币，只允许选择已有占卜缓存的代币进行对比。

**Q9：查询次数可以作弊吗？**  
A：理论上可以通过脚本刷查询次数。如果需要防止作弊，可以添加限流机制（如同一IP每分钟最多查询10次）。

**Q10：查询次数会清零吗？**  
A：不会。查询次数是累计值，永久保留。除非手动删除占卜缓存记录。

---

**文档版本**：v3.0 (Final)  
**最后更新**：2025-01-17  
**状态**：待确认并实施
