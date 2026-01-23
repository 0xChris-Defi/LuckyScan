# 🍀 LuckyScan

<div align="center">

**融合古今智慧，分析加密未来**

一个结合传统占卜方法与现代数据分析的加密货币玄学分析平台

[English](./README_EN.md) | 简体中文

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB)](https://reactjs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-22-339933)](https://nodejs.org/)

</div>

## ✨ 项目简介

LuckyScan 是一个创新的加密货币分析工具，将传统的东方占卜智慧（六爻、梅花易数、塔罗牌、占星骰子）与现代区块链数据相结合，为加密货币投资者提供独特的多维度分析视角。

### 🎯 核心特性

- **🔮 四大占卜系统**
  - **六爻排盘**：基于时间戳生成卦象，分析本卦、变卦、六亲、世应、六神
  - **梅花易数**：展示本卦、互卦、变卦、错卦、综卦五个卦象及体用关系
  - **塔罗牌**：随机抽取三张牌（过去、现状、未来），支持正逆位解读
  - **占星骰子**：模拟掷骰子（行星、星座、宫位），提供占星学解读

- **📊 智能评分系统**
  - 四大占卜方法加权计算（六爻35% + 梅花25% + 塔罗20% + 骰子20%）
  - 五级评级体系（大吉、吉、中平、凶、大凶）
  - 圆环进度条可视化展示

- **💹 实时价格数据**
  - 集成 DexScreener API 获取实时价格
  - 24小时价格趋势图表（使用 Recharts）
  - 支持 Solana 和 EVM 链代币

- **🔐 多种登录方式**
  - Web3 钱包登录（RainbowKit + wagmi）
  - Google OAuth 登录
  - Twitter/X OAuth 登录

- **📱 用户功能**
  - 历史记录保存和查询
  - 代币收藏功能
  - 代币对比分析（雷达图）
  - 热门代币展示（按查询次数排序）

- **🤖 Telegram Bot 集成**
  - 支持通过 Telegram Bot 查询代币占卜结果
  - Webhook 模式实时推送

- **🎨 赛博朋克设计**
  - 霓虹绿 + 紫色渐变主题
  - 响应式布局，完美适配移动端
  - 流畅的动画和交互效果

## 🚀 快速开始

### 前置要求

- Node.js 22+
- pnpm 8+
- MySQL 8+ 或 TiDB（推荐）

### 安装步骤

1. **克隆仓库**

```bash
git clone https://github.com/yourusername/luckyscan.git
cd luckyscan
```

2. **安装依赖**

```bash
pnpm install
```

3. **配置环境变量**

复制 `.env.example` 为 `.env` 并填入配置：

```bash
cp .env.example .env
```

必填配置：
- `DATABASE_URL`: MySQL/TiDB 连接字符串
- `SESSION_SECRET`: Session 加密密钥（随机字符串）
- `JWT_SECRET`: JWT 签名密钥（随机字符串）

可选配置（根据需要启用功能）：
- Google OAuth: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- Twitter OAuth: `TWITTER_CONSUMER_KEY`, `TWITTER_CONSUMER_SECRET`
- Telegram Bot: `TELEGRAM_BOT_TOKEN`, `PUBLIC_DOMAIN`
- 第三方API: `AVE_API_KEY`, `OKX_API_KEY`, `OKX_SECRET_KEY`, `OKX_PASSPHRASE`

4. **初始化数据库**

```bash
pnpm db:push
```

5. **启动开发服务器**

```bash
pnpm dev
```

访问 http://localhost:3000

### 生产部署

1. **构建项目**

```bash
pnpm build
```

2. **启动生产服务器**

```bash
NODE_ENV=production node dist/index.js
```

## 📁 项目结构

```
luckyscan_web/
├── client/                 # 前端代码
│   ├── src/
│   │   ├── pages/         # 页面组件
│   │   ├── components/    # UI组件
│   │   ├── hooks/         # 自定义Hooks
│   │   ├── lib/           # 工具库（tRPC、wagmi等）
│   │   └── index.css      # 全局样式
│   ├── public/            # 静态资源
│   └── index.html         # HTML模板
├── server/                # 后端代码
│   ├── _core/             # 核心框架（OAuth、tRPC、Vite等）
│   ├── divination/        # 占卜算法
│   │   ├── liuyao.ts     # 六爻算法
│   │   ├── meihua.ts     # 梅花易数算法
│   │   ├── tarot.ts      # 塔罗牌算法
│   │   └── dice.ts       # 占星骰子算法
│   ├── telegram/          # Telegram Bot
│   ├── db.ts              # 数据库查询
│   ├── routers.ts         # tRPC路由
│   └── oauthRouter.ts     # OAuth路由
├── drizzle/               # 数据库Schema和迁移
│   ├── schema.ts          # 数据表定义
│   └── migrations/        # 迁移文件
├── shared/                # 前后端共享代码
└── storage/               # S3存储工具

```

## 🛠️ 技术栈

### 前端
- **框架**: React 19 + TypeScript 5.9
- **样式**: Tailwind CSS 4 + shadcn/ui
- **状态管理**: TanStack Query (React Query)
- **路由**: Wouter
- **图表**: Recharts
- **Web3**: RainbowKit + wagmi + viem
- **构建工具**: Vite 6

### 后端
- **运行时**: Node.js 22
- **框架**: Express 4
- **API**: tRPC 11
- **数据库**: Drizzle ORM + MySQL/TiDB
- **认证**: Passport.js (Google/Twitter OAuth) + Web3签名
- **Bot**: Telegram Bot API

### 开发工具
- **包管理**: pnpm
- **代码格式化**: Prettier
- **测试**: Vitest

## 🔧 核心功能实现

### 占卜算法

#### 六爻排盘
- 根据当前时间戳计算年月日时干支
- 使用农历库（lunar-typescript）进行干支计算
- 实现六神、六亲、世应、动爻、空亡等完整排盘逻辑
- 评分逻辑：基础分50 + 动爻调整 + 世应调整 + 五行平衡调整

#### 梅花易数
- 基于时间戳生成本卦、互卦、变卦、错卦、综卦
- 计算体用关系和五行生克
- 评分逻辑：基础分50 + 体用关系调整 + 卦名吉凶调整 + 五行属性调整

#### 塔罗牌
- 随机抽取三张牌（过去、现状、未来）
- 支持正逆位判断
- 评分逻辑：基础分50 + 单牌评分×牌位权重 + 牌组合调整

#### 占星骰子
- 随机生成行星、星座、宫位组合
- 根据占星学原理进行解读
- 评分逻辑：基础分50 + 行星调整 + 星座调整 + 宫位调整 + 特殊组合加分

### 数据缓存策略

- **占卜结果缓存**: 全局缓存，相同代币24小时内返回相同结果
- **价格数据缓存**: 24小时缓存，减少API调用
- **查询次数统计**: 每次查询自动增加计数，用于热门代币排序

### 钱包登录流程

1. 用户连接钱包（RainbowKit）
2. 后端生成随机 nonce
3. 用户签名包含 nonce 的消息
4. 后端验证签名（viem）
5. 创建 session 并返回 cookie

## 📖 API 文档

### tRPC 路由

#### `divination.analyze`
分析代币占卜结果

**输入**:
```typescript
{
  contractAddress: string;  // 代币合约地址
}
```

**输出**:
```typescript
{
  contractAddress: string;
  tokenInfo: {
    name: string;
    symbol: string;
    price: number;
    priceChange24h: number;
  };
  divination: {
    liuyao: { /* 六爻结果 */ };
    meihua: { /* 梅花易数结果 */ };
    tarot: { /* 塔罗牌结果 */ };
    dice: { /* 占星骰子结果 */ };
  };
  scores: {
    overall: number;        // 综合评分 (0-100)
    level: string;          // 评级 (大吉/吉/中平/凶/大凶)
    individual_scores: {
      liuyao: { score: number; level: string; };
      meihua: { score: number; level: string; };
      tarot: { score: number; level: string; };
      dice: { score: number; level: string; };
    };
  };
  queryCount: number;       // 查询次数
  timestamp: number;        // 占卜时间戳
}
```

#### `home.getHotTokens`
获取热门代币列表

**输出**:
```typescript
Array<{
  contractAddress: string;
  tokenName: string;
  tokenSymbol: string;
  queryCount: number;
  lastPrice: number;
  priceChange24h: number;
}>
```

#### `history.getHistory`
获取用户历史记录

**输入**:
```typescript
{
  page: number;
  pageSize: number;
}
```

#### `favorites.list`
获取用户收藏列表

#### `auth.me`
获取当前用户信息

### OAuth 路由

- `GET /auth/google` - Google登录
- `GET /auth/google/callback` - Google回调
- `GET /auth/twitter` - Twitter登录
- `GET /auth/twitter/callback` - Twitter回调

### 钱包认证路由

- `POST /api/trpc/walletAuth.getNonce` - 获取签名nonce
- `POST /api/trpc/walletAuth.login` - 钱包登录
- `POST /api/trpc/walletAuth.logout` - 登出

## 🤝 贡献指南

欢迎贡献代码！请查看 [CONTRIBUTING.md](./CONTRIBUTING.md) 了解详细的贡献流程。

### 开发流程

1. Fork 本仓库
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

### 代码规范

- 使用 TypeScript 编写代码
- 遵循 Prettier 格式化规范
- 提交前运行 `pnpm format` 格式化代码
- 为新功能编写单元测试（Vitest）

## 📄 开源协议

本项目采用 [MIT License](./LICENSE) 开源协议。

## 🙏 致谢

- [shadcn/ui](https://ui.shadcn.com/) - 精美的UI组件库
- [RainbowKit](https://www.rainbowkit.com/) - Web3钱包连接
- [tRPC](https://trpc.io/) - 类型安全的API
- [DexScreener](https://dexscreener.com/) - 加密货币价格数据
- [lunar-typescript](https://github.com/6tail/lunar-typescript) - 农历库

## ⚠️ 免责声明

本平台的分析结果仅供参考，不构成任何投资建议。占卜结果基于传统方法和算法，不代表真实的市场走势。使用本平台进行的任何投资决策所产生的后果，用户需自行承担。

## 📞 联系方式

- Twitter: [@luckyscan_ai](https://x.com/luckyscan_ai)
- Telegram: [LuckyScan Bot](https://t.me/LuckyScan_TG_bot)
- GitHub Issues: [提交问题](https://github.com/yourusername/luckyscan/issues)

---

<div align="center">

**⭐ 如果这个项目对你有帮助，请给个 Star！**

Made with ❤️ by LuckyScan Team

</div>
