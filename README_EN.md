# 🍀 LuckyScan

<div align="center">

**Bridging Ancient Wisdom and Crypto Future**

A cryptocurrency mystical analysis platform combining traditional divination methods with modern data analytics

[English](./README_EN.md) | [简体中文](./README.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB)](https://reactjs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-22-339933)](https://nodejs.org/)

</div>

## ✨ Introduction

LuckyScan is an innovative cryptocurrency analysis tool that combines traditional Eastern divination wisdom (I Ching, Plum Blossom Numerology, Tarot, Astrology Dice) with modern blockchain data to provide unique multi-dimensional analytical perspectives for crypto investors.

### 🎯 Core Features

- **🔮 Four Divination Systems**
  - **I Ching (Liu Yao)**: Generate hexagrams based on timestamps, analyze original hexagram, changing hexagram, six relatives, world-response positions, and six spirits
  - **Plum Blossom Numerology**: Display five hexagrams (original, mutual, changing, opposite, inverse) and body-function relationships
  - **Tarot Cards**: Randomly draw three cards (past, present, future) with upright/reversed interpretations
  - **Astrology Dice**: Simulate dice rolls (planet, zodiac, house) with astrological readings

- **📊 Intelligent Scoring System**
  - Weighted calculation from four divination methods (I Ching 35% + Plum Blossom 25% + Tarot 20% + Dice 20%)
  - Five-level rating system (Extremely Auspicious, Auspicious, Neutral, Inauspicious, Extremely Inauspicious)
  - Circular progress bar visualization

- **💹 Real-time Price Data**
  - Integrated DexScreener API for real-time pricing
  - 24-hour price trend charts (using Recharts)
  - Support for Solana and EVM chain tokens

- **🔐 Multiple Login Methods**
  - Web3 wallet login (RainbowKit + wagmi)
  - Google OAuth login
  - Twitter/X OAuth login

- **📱 User Features**
  - History record saving and querying
  - Token favorites functionality
  - Token comparison analysis (radar chart)
  - Hot tokens display (sorted by query count)

- **🤖 Telegram Bot Integration**
  - Query token divination results via Telegram Bot
  - Webhook mode for real-time push notifications

- **🎨 Cyberpunk Design**
  - Neon green + purple gradient theme
  - Responsive layout, perfectly adapted for mobile
  - Smooth animations and interactive effects

## 🚀 Quick Start

### Prerequisites

- Node.js 22+
- pnpm 8+
- MySQL 8+ or TiDB (recommended)

### Installation Steps

1. **Clone the repository**

```bash
git clone https://github.com/0xChris-Defi/LuckyScan.git
cd LuckyScan
```

2. **Install dependencies**

```bash
pnpm install
```

3. **Configure environment variables**

Copy `.env.example` to `.env` and fill in the configuration:

```bash
cp .env.example .env
```

Required configuration:
- `DATABASE_URL`: MySQL/TiDB connection string
- `SESSION_SECRET`: Session encryption key (random string)
- `JWT_SECRET`: JWT signing key (random string)

Optional configuration (enable features as needed):
- Google OAuth: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- Twitter OAuth: `TWITTER_CONSUMER_KEY`, `TWITTER_CONSUMER_SECRET`
- Telegram Bot: `TELEGRAM_BOT_TOKEN`, `PUBLIC_DOMAIN`
- Third-party APIs: `AVE_API_KEY`, `OKX_API_KEY`, `OKX_SECRET_KEY`, `OKX_PASSPHRASE`

4. **Initialize database**

```bash
pnpm db:push
```

5. **Start development server**

```bash
pnpm dev
```

Visit http://localhost:3000

### Production Deployment

1. **Build the project**

```bash
pnpm build
```

2. **Start production server**

```bash
NODE_ENV=production node dist/index.js
```

## 📁 Project Structure

```
luckyscan_web/
├── client/                 # Frontend code
│   ├── src/
│   │   ├── pages/         # Page components
│   │   ├── components/    # UI components
│   │   ├── hooks/         # Custom hooks
│   │   ├── lib/           # Utility libraries (tRPC, wagmi, etc.)
│   │   └── index.css      # Global styles
│   ├── public/            # Static assets
│   └── index.html         # HTML template
├── server/                # Backend code
│   ├── _core/             # Core framework (OAuth, tRPC, Vite, etc.)
│   ├── divination/        # Divination algorithms
│   │   ├── liuyao.ts     # I Ching algorithm
│   │   ├── meihua.ts     # Plum Blossom algorithm
│   │   ├── tarot.ts      # Tarot algorithm
│   │   └── dice.ts       # Astrology Dice algorithm
│   ├── telegram/          # Telegram Bot
│   ├── db.ts              # Database queries
│   ├── routers.ts         # tRPC routes
│   └── oauthRouter.ts     # OAuth routes
├── drizzle/               # Database schema and migrations
│   ├── schema.ts          # Table definitions
│   └── migrations/        # Migration files
├── shared/                # Shared code between frontend and backend
└── storage/               # S3 storage utilities

```

## 🛠️ Tech Stack

### Frontend
- **Framework**: React 19 + TypeScript 5.9
- **Styling**: Tailwind CSS 4 + shadcn/ui
- **State Management**: TanStack Query (React Query)
- **Routing**: Wouter
- **Charts**: Recharts
- **Web3**: RainbowKit + wagmi + viem
- **Build Tool**: Vite 6

### Backend
- **Runtime**: Node.js 22
- **Framework**: Express 4
- **API**: tRPC 11
- **Database**: Drizzle ORM + MySQL/TiDB
- **Authentication**: Passport.js (Google/Twitter OAuth) + Web3 signatures
- **Bot**: Telegram Bot API

### Development Tools
- **Package Manager**: pnpm
- **Code Formatting**: Prettier
- **Testing**: Vitest

## 🔧 Core Implementation

### Divination Algorithms

#### I Ching (Liu Yao)
- Calculate year, month, day, and hour stems and branches based on current timestamp
- Use lunar calendar library (lunar-typescript) for stem-branch calculations
- Implement complete hexagram logic including six spirits, six relatives, world-response positions, changing lines, and void positions
- Scoring logic: Base score 50 + changing line adjustments + world-response adjustments + five-element balance adjustments

#### Plum Blossom Numerology
- Generate original, mutual, changing, opposite, and inverse hexagrams based on timestamp
- Calculate body-function relationships and five-element interactions
- Scoring logic: Base score 50 + body-function relationship adjustments + hexagram name auspiciousness adjustments + five-element attribute adjustments

#### Tarot Cards
- Randomly draw three cards (past, present, future)
- Support upright/reversed position determination
- Scoring logic: Base score 50 + individual card score × position weight + card combination adjustments

#### Astrology Dice
- Randomly generate planet, zodiac, and house combinations
- Interpret based on astrological principles
- Scoring logic: Base score 50 + planet adjustments + zodiac adjustments + house adjustments + special combination bonuses

### Data Caching Strategy

- **Divination Results Cache**: Global cache, same token returns same result within 24 hours
- **Price Data Cache**: 24-hour cache to reduce API calls
- **Query Count Statistics**: Automatically increment count per query for hot token sorting

### Wallet Login Flow

1. User connects wallet (RainbowKit)
2. Backend generates random nonce
3. User signs message containing nonce
4. Backend verifies signature (viem)
5. Create session and return cookie

## 📖 API Documentation

### tRPC Routes

#### `divination.analyze`
Analyze token divination results

**Input**:
```typescript
{
  contractAddress: string;  // Token contract address
}
```

**Output**:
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
    liuyao: { /* I Ching results */ };
    meihua: { /* Plum Blossom results */ };
    tarot: { /* Tarot results */ };
    dice: { /* Astrology Dice results */ };
  };
  scores: {
    overall: number;        // Overall score (0-100)
    level: string;          // Rating (Extremely Auspicious/Auspicious/Neutral/Inauspicious/Extremely Inauspicious)
    individual_scores: {
      liuyao: { score: number; level: string; };
      meihua: { score: number; level: string; };
      tarot: { score: number; level: string; };
      dice: { score: number; level: string; };
    };
  };
  queryCount: number;       // Query count
  timestamp: number;        // Divination timestamp
}
```

#### `home.getHotTokens`
Get hot tokens list

**Output**:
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
Get user history records

**Input**:
```typescript
{
  page: number;
  pageSize: number;
}
```

#### `favorites.list`
Get user favorites list

#### `auth.me`
Get current user information

### OAuth Routes

- `GET /auth/google` - Google login
- `GET /auth/google/callback` - Google callback
- `GET /auth/twitter` - Twitter login
- `GET /auth/twitter/callback` - Twitter callback

### Wallet Authentication Routes

- `POST /api/trpc/walletAuth.getNonce` - Get signing nonce
- `POST /api/trpc/walletAuth.login` - Wallet login
- `POST /api/trpc/walletAuth.logout` - Logout

## 🤝 Contributing

Contributions are welcome! Please see [CONTRIBUTING.md](./CONTRIBUTING.md) for detailed contribution guidelines.

### Development Workflow

1. Fork this repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Code Standards

- Write code in TypeScript
- Follow Prettier formatting standards
- Run `pnpm format` before committing to format code
- Write unit tests for new features (Vitest)

## 📄 License

This project is licensed under the [MIT License](./LICENSE).

## 🙏 Acknowledgments

- [shadcn/ui](https://ui.shadcn.com/) - Beautiful UI component library
- [RainbowKit](https://www.rainbowkit.com/) - Web3 wallet connection
- [tRPC](https://trpc.io/) - Type-safe API
- [DexScreener](https://dexscreener.com/) - Cryptocurrency price data
- [lunar-typescript](https://github.com/6tail/lunar-typescript) - Lunar calendar library

## ⚠️ Disclaimer

The analysis results of this platform are for reference only and do not constitute any investment advice. Divination results are based on traditional methods and algorithms and do not represent actual market trends. Users are responsible for any consequences resulting from investment decisions made using this platform.

## 📞 Contact

- Twitter: [@luckyscan_ai](https://x.com/luckyscan_ai)
- Telegram: [LuckyScan Bot](https://t.me/LuckyScan_TG_bot)
- GitHub Issues: [Submit Issues](https://github.com/0xChris-Defi/LuckyScan/issues)

---

<div align="center">

**⭐ If this project helps you, please give it a Star!**

Made with ❤️ by LuckyScan Team

</div>
