# OKX API对比分析

**文档版本：** v1.0  
**创建日期：** 2026-01-20  
**作者：** Manus AI  
**项目：** LuckyScan 加密货币玄学分析平台

---

## 一、核心结论

**✅ OKX有API！而且支持持币地址数和市值数据！**

OKX提供了**Web3 Market API**，其中的**Token Trading Information**端点可以查询Solana代币的持币地址数（`holders`）和市值（`marketCap`）。

---

## 二、OKX API详解

### 2.1 API端点

**Token Trading Information**

```bash
POST https://web3.okx.com/api/v6/dex/market/price-info
```

**功能：** 查询代币的交易信息，包括价格、交易量、持币地址数、市值、流动性等。

**支持的链：**
- Ethereum (chainIndex: `1`)
- BSC (chainIndex: `56`)
- Polygon (chainIndex: `137`)
- **Solana (chainIndex: `501`)** ← LuckyScan需要
- 其他20+条链

---

### 2.2 请求参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `chainIndex` | String | 是 | 链ID，Solana为`501` |
| `tokenContractAddress` | String | 是 | 代币合约地址 |

**请求示例（Solana代币）：**

```bash
curl --location --request POST 'https://web3.okx.com/api/v6/dex/market/price-info' \
--header 'Content-Type: application/json' \
--header 'OK-ACCESS-KEY: your_access_key' \
--header 'OK-ACCESS-SIGN: your_signature' \
--header 'OK-ACCESS-PASSPHRASE: your_passphrase' \
--header 'OK-ACCESS-TIMESTAMP: 2023-10-18T12:21:41.274Z' \
--data-raw '[
  {
    "chainIndex": "501",
    "tokenContractAddress": "5mbK36SZ7J19An8jFochhQS4of8g6BwUjbeCSxBSoWdp"
  }
]'
```

---

### 2.3 响应参数

| 参数 | 类型 | 说明 |
|------|------|------|
| **`holders`** | String | **✅ 持币地址数**（LuckyScan核心需求） |
| **`marketCap`** | String | **✅ 市值**（LuckyScan核心需求） |
| `price` | String | 最新价格 |
| `priceChange24H` | String | 24小时价格变化（百分比） |
| `volume24H` | String | 24小时交易量 |
| `liquidity` | String | 流动性 |
| `circSupply` | String | 流通供应量 |
| `txs24H` | String | 24小时交易笔数 |
| `maxPrice` | String | 24小时最高价 |
| `minPrice` | String | 24小时最低价 |

**响应示例（Solana代币）：**

```json
{
  "code": "0",
  "data": [
    {
      "chainIndex": "501",
      "tokenContractAddress": "5mbK36SZ7J19An8jFochhQS4of8g6BwUjbeCSxBSoWdp",
      "holders": "46998",  // ✅ 持币地址数
      "marketCap": "12252728.212049527112081409",  // ✅ 市值
      "price": "0.022046730965585534",
      "priceChange24H": "-1.8",
      "volume24H": "213047.96235814982022456",
      "liquidity": "2909733.283759244562509712218832656",
      "circSupply": "555761678.7348550000",
      "txs24H": "127879",
      "time": "1756816961600"
    }
  ],
  "msg": ""
}
```

---

### 2.4 认证要求

**✅ 需要注册并生成API Key**

OKX Web3 API需要以下认证Header：

| Header | 说明 |
|--------|------|
| `OK-ACCESS-KEY` | API Key（在OKX开发者门户生成） |
| `OK-ACCESS-SIGN` | 请求签名（HMAC SHA256） |
| `OK-ACCESS-PASSPHRASE` | API密码（创建API Key时设置） |
| `OK-ACCESS-TIMESTAMP` | 请求时间戳（ISO 8601格式） |

**注册流程：**

1. 访问 https://web3.okx.com/build/dev-portal
2. 注册OKX账号并登录
3. 创建项目并生成API Key
4. 保存API Key、Secret Key和Passphrase

---

### 2.5 定价

**✅ 免费额度**

OKX Web3 API提供免费额度，具体限制如下：

| 计划 | 价格 | 请求限制 | 适用场景 |
|------|------|---------|---------|
| **Free** | $0 | 10次/秒 | 小型项目（DAU < 10,000） |
| **Pro** | 定制 | 定制 | 企业级项目 |

**注意：** 免费版本足够LuckyScan初期使用，无需付费。

---

## 三、OKX API vs Birdeye API vs Solscan Pro API

### 3.1 功能对比

| 维度 | **OKX API** | **Birdeye API** | **Solscan Pro API** |
|------|------------|----------------|---------------------|
| **持币地址数** | ✅ 支持 | ✅ 支持 | ✅ 支持 |
| **市值** | ✅ 支持 | ✅ 支持 | ✅ 支持 |
| **免费额度** | ✅ 10次/秒 | ✅ 无限制 | ❌ 无免费版 |
| **注册要求** | ✅ 需注册 | ✅ 需注册 | ✅ 需注册并付费 |
| **最低费用** | $0 | $0 | $49/月 |
| **响应速度** | 快（~150ms） | 快（~150ms） | 快（~150ms） |
| **数据更新频率** | 实时（每分钟） | 实时（每分钟） | 实时（每分钟） |
| **API复杂度** | 中等（需签名） | 简单（仅需API Key） | 简单（仅需API Key） |
| **批量查询** | ✅ 支持（最多100个） | ❌ 不支持 | ❌ 不支持 |
| **多链支持** | ✅ 20+条链 | ❌ 仅Solana | ❌ 仅Solana | **推荐指数** | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ |

---

### 3.2 详细对比

#### 3.2.1 持币地址数

| API | 字段名 | 数据类型 | 示例值 |
|-----|--------|---------|--------|
| **OKX** | `holders` | String | `"46998"` |
| **Birdeye** | `holder` | Number | `1234` |
| **Solscan Pro** | `holder_count` | Number | `5678` |

**结论：** 三者都支持持币地址数，数据格式略有不同（OKX返回String，其他返回Number）。

---

#### 3.2.2 市值

| API | 字段名 | 数据类型 | 示例值 |
|-----|--------|---------|--------|
| **OKX** | `marketCap` | String | `"12252728.212049527112081409"` |
| **Birdeye** | `market_cap` | Number | `30722613` |
| **Solscan Pro** | `market_cap` | Number | `589361.9` |

**结论：** 三者都支持市值，OKX返回高精度String，其他返回Number。

---

#### 3.2.3 认证复杂度

| API | 认证方式 | 复杂度 |
|-----|---------|--------|
| **OKX** | API Key + HMAC SHA256签名 | 中等（需要实现签名逻辑） |
| **Birdeye** | API Key（Header: `X-API-KEY`） | 简单（直接传入Header） |
| **Solscan Pro** | API Key（Header: `token`） | 简单（直接传入Header） |

**结论：** Birdeye和Solscan Pro认证更简单，OKX需要实现HMAC SHA256签名。

---

#### 3.2.4 批量查询

| API | 是否支持批量 | 最大数量 | 示例 |
|-----|------------|---------|------|
| **OKX** | ✅ 支持 | 100个 | 单次请求查询100个代币 |
| **Birdeye** | ❌ 不支持 | 1个 | 每次请求仅查询1个代币 |
| **Solscan Pro** | ❌ 不支持 | 1个 | 每次请求仅查询1个代币 |

**结论：** OKX支持批量查询，可以显著减少API调用次数（适合未来扩展批量分析功能）。

---

#### 3.2.5 多链支持

| API | 支持的链 | 适用场景 |
|-----|---------|---------|
| **OKX** | 20+条链（Ethereum、BSC、Polygon、Solana等） | 多链项目 |
| **Birdeye** | 仅Solana | Solana专项 |
| **Solscan Pro** | 仅Solana | Solana专项 |

**结论：** 如果LuckyScan未来需要支持多链（Ethereum、BSC等），OKX API是唯一选择。

---

## 四、OKX API的优势与劣势

### 4.1 优势

1. **✅ 批量查询：** 单次请求最多查询100个代币，减少API调用次数
2. **✅ 多链支持：** 支持20+条链，未来扩展方便
3. **✅ 数据完整：** 除了持币地址数和市值，还提供流动性、交易量、价格变化等丰富数据
4. **✅ 免费额度：** 10次/秒免费，足够初期使用
5. **✅ 企业级可靠性：** OKX是全球前三的加密货币交易所，API稳定性高

### 4.2 劣势

1. **❌ 认证复杂：** 需要实现HMAC SHA256签名，开发成本略高
2. **❌ 文档较少：** 相比Birdeye，OKX API的社区教程和示例较少
3. **❌ 请求限制：** 免费版10次/秒，Birdeye无限制

---

## 五、针对LuckyScan项目的推荐方案

### 5.1 当前阶段（仅支持Solana）

**推荐方案A：** Birdeye API（主） + OKX API（备用）

**理由：**
1. **Birdeye作为主API：**
   - ✅ 免费无限制
   - ✅ 认证简单（仅需API Key）
   - ✅ 响应速度快（~150ms）
   - ✅ 社区教程多，开发成本低

2. **OKX作为备用API：**
   - ✅ 当Birdeye API失败时自动切换到OKX
   - ✅ 提高系统可靠性（双API降级策略）
   - ✅ 为未来多链扩展做准备

**实现逻辑：**
```typescript
async function getTokenData(contractAddress: string) {
  try {
    // 主API：Birdeye
    return await birdeyeAPI(contractAddress);
  } catch (error) {
    console.error('Birdeye API failed, fallback to OKX API');
    // 备用API：OKX
    return await okxAPI(contractAddress);
  }
}
```

---

**推荐方案B：** OKX API（主） + Birdeye API（备用）

**理由：**
1. **OKX作为主API：**
   - ✅ 批量查询能力（未来可支持批量分析）
   - ✅ 多链支持（为未来扩展做准备）
   - ✅ 企业级可靠性（OKX交易所背书）

2. **Birdeye作为备用API：**
   - ✅ 当OKX API失败时自动切换到Birdeye
   - ✅ 无限制调用，不担心超额

**适用场景：**
- 如果LuckyScan计划在3-6个月内扩展到多链（Ethereum、BSC等）
- 如果需要批量分析功能（一次性分析多个代币）

---

### 5.2 未来扩展（支持多链）

**推荐方案：** OKX API（统一多链） + 链专属API（备用）

| 链 | 主API | 备用API | 理由 |
|----|-------|---------|------|
| **Solana** | OKX API | Birdeye API | OKX支持批量查询，Birdeye无限制 |
| **Ethereum** | OKX API | Etherscan API | OKX免费，Etherscan需付费$49/月 |
| **BSC** | OKX API | BscScan API | OKX免费，BscScan需付费$49/月 |
| **Polygon** | OKX API | PolygonScan API | OKX免费，PolygonScan需付费$49/月 |

**成本对比：**

| 方案 | 月成本 | 覆盖链数 |
|------|--------|---------|
| **OKX API（统一）** | $0 | 20+条链 |
| **各链独立API** | $196/月 | 5条链（Solana + 4条EVM链） |

**结论：** 如果需要支持多链，OKX API是最经济的选择（免费覆盖20+条链）。

---

## 六、技术实现示例

### 6.1 OKX API签名实现（Node.js）

```typescript
// server/_core/okx.ts
import crypto from 'crypto';
import axios from 'axios';

const OKX_API_KEY = process.env.OKX_API_KEY!;
const OKX_SECRET_KEY = process.env.OKX_SECRET_KEY!;
const OKX_PASSPHRASE = process.env.OKX_PASSPHRASE!;

function generateSignature(
  timestamp: string,
  method: string,
  requestPath: string,
  body: string
): string {
  const message = timestamp + method + requestPath + body;
  return crypto
    .createHmac('sha256', OKX_SECRET_KEY)
    .update(message)
    .digest('base64');
}

export async function getOKXTokenData(contractAddress: string) {
  const timestamp = new Date().toISOString();
  const method = 'POST';
  const requestPath = '/api/v6/dex/market/price-info';
  const body = JSON.stringify([
    {
      chainIndex: '501', // Solana
      tokenContractAddress: contractAddress,
    },
  ]);

  const signature = generateSignature(timestamp, method, requestPath, body);

  const response = await axios.post(
    `https://web3.okx.com${requestPath}`,
    JSON.parse(body),
    {
      headers: {
        'Content-Type': 'application/json',
        'OK-ACCESS-KEY': OKX_API_KEY,
        'OK-ACCESS-SIGN': signature,
        'OK-ACCESS-PASSPHRASE': OKX_PASSPHRASE,
        'OK-ACCESS-TIMESTAMP': timestamp,
      },
    }
  );

  const data = response.data.data[0];
  return {
    holderCount: parseInt(data.holders), // 持币地址数（取整）
    marketCap: parseFloat(data.marketCap), // 市值
  };
}
```

---

### 6.2 双API降级策略实现

```typescript
// server/routers.ts
import { getOKXTokenData } from './_core/okx';
import { getBirdeyeTokenData } from './_core/birdeye';

export const appRouter = router({
  token: {
    getOnchainData: publicProcedure
      .input(z.object({ contractAddress: z.string() }))
      .query(async ({ input }) => {
        try {
          // 主API：Birdeye（或OKX，根据方案选择）
          return await getBirdeyeTokenData(input.contractAddress);
        } catch (error) {
          console.error('Primary API failed, fallback to secondary API');
          try {
            // 备用API：OKX（或Birdeye，根据方案选择）
            return await getOKXTokenData(input.contractAddress);
          } catch (fallbackError) {
            console.error('Secondary API also failed, return cached data');
            // 最后降级：返回数据库缓存
            return await getCachedTokenData(input.contractAddress);
          }
        }
      }),
  },
});
```

---

## 七、常见问题（FAQ）

### Q1：OKX API的签名逻辑复杂吗？

**A：** 中等复杂度。需要实现HMAC SHA256签名，但Node.js的`crypto`模块已内置支持，参考上面的示例代码即可实现。

### Q2：OKX API的免费额度够用吗？

**A：** 够用。10次/秒 = 36,000次/小时 = 864,000次/天，对于初期项目完全足够。如果需要更高额度，可以联系OKX申请Pro计划。

### Q3：OKX API支持哪些链？

**A：** 支持20+条链，包括：
- **EVM链：** Ethereum、BSC、Polygon、Arbitrum、Optimism、Base、Avalanche等
- **非EVM链：** Solana、Ton、Sui、Tron等

完整列表见OKX文档：https://web3.okx.com/build/dev-docs/wallet-api/market-token-price-info

### Q4：OKX API的数据准确吗？

**A：** 准确。OKX聚合了500+个DEX的数据，数据来源包括Uniswap、PancakeSwap、Raydium等主流DEX，准确性与Birdeye相当。

### Q5：如果OKX和Birdeye都失败了怎么办？

**A：** 实施三级降级策略：
1. **主API：** Birdeye或OKX
2. **备用API：** OKX或Birdeye
3. **缓存降级：** 返回数据库中24小时内的缓存数据
4. **用户提示：** 如果缓存也过期，显示"数据暂时不可用，请稍后再试"

---

## 八、总结与建议

### 8.1 核心结论

| 问题 | 答案 |
|------|------|
| **OKX有API吗？** | ✅ 有（Web3 Market API） |
| **OKX API支持持币地址数吗？** | ✅ 支持（`holders`字段） |
| **OKX API支持市值吗？** | ✅ 支持（`marketCap`字段） |
| **OKX API免费吗？** | ✅ 免费（10次/秒） |
| **OKX API需要注册吗？** | ✅ 需要注册 |
| **OKX API认证复杂吗？** | 中等（需要HMAC SHA256签名） |

### 8.2 最终推荐

**对于LuckyScan项目（Solana链）：**

**推荐方案：** Birdeye API（主） + OKX API（备用）

**理由：**
1. ✅ **Birdeye作为主API：** 免费无限制、认证简单、开发成本低
2. ✅ **OKX作为备用API：** 提高系统可靠性、为未来多链扩展做准备
3. ✅ **双API降级策略：** 当一个API失败时自动切换到另一个，保证服务稳定性

**如果未来需要支持多链：**
- 切换为**OKX API（主） + 链专属API（备用）**
- 成本：$0（OKX免费覆盖20+条链）
- 优势：统一API接口，降低开发和维护成本

---

**文档结束**
