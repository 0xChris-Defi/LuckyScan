# 🍀 LuckyScan

<div align="center">

**Bridging Ancient Wisdom and Crypto Future**

A cryptocurrency mystical analysis platform combining traditional divination methods with modern data analytics

English | [简体中文](./README.md)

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

## 🔮 Divination Logic Explained

### 1️⃣ I Ching (Liu Yao) Divination

**Core Logic:**
1. **Hexagram Generation** - Generate 6 lines based on timestamp modulo operation
2. **Hexagram Decoration** - Add six relatives (parents, brothers, children, wealth, officials), world-response positions
3. **Changing Hexagram Analysis** - Determine changing lines, generate changing hexagram
4. **Fortune Interpretation** - Analyze hexagram meaning, line positions, six relatives relationships

**Scoring Algorithm:**
```
Base Score = 50
+ Auspicious hexagram bonus (0-20 points)
+ Favorable line position bonus (0-15 points)
+ Six relatives prosperity bonus (0-10 points)
+ World-response harmony bonus (0-5 points)
- Inauspicious hexagram penalty (0-20 points)
- Unfavorable line position penalty (0-15 points)
```

**Rating Criteria:**
- **Great Fortune (80-100)** - Auspicious hexagram + favorable line position + six relatives prosperity
- **Fortune (60-80)** - Relatively auspicious hexagram + stable line position
- **Neutral (40-60)** - Mixed fortune hexagram + uncertain line position
- **Misfortune (20-40)** - Relatively inauspicious hexagram + unfavorable line position
- **Great Misfortune (0-20)** - Inauspicious hexagram + extremely unfavorable line position

---

### 2️⃣ Plum Blossom Numerology

**Core Logic:**
1. **Hexagram Generation** - Generate upper and lower trigrams based on time (hour, minute, second)
2. **Mutual Hexagram Calculation** - Calculate mutual hexagram from 2nd, 3rd, 4th lines of original hexagram
3. **Changing Hexagram Determination** - Determine changing line position, generate changing hexagram
4. **Host-Guest Analysis** - Analyze host-guest relationship, determine fortune

**Scoring Algorithm:**
```
Base Score = 50
+ Host trigram prosperity bonus (0-25 points)
+ Favorable five elements relationship bonus (0-15 points)
+ Auspicious mutual hexagram bonus (0-10 points)
- Guest trigram restraint penalty (0-25 points)
- Unfavorable five elements relationship penalty (0-15 points)
```

**Five Elements Relationships:**
- **Generating** - Wood→Fire→Earth→Metal→Water→Wood (bonus)
- **Restraining** - Wood restrains Earth, Earth restrains Water, Water restrains Fire, Fire restrains Metal, Metal restrains Wood (penalty)

---

### 3️⃣ Tarot Cards

**Core Logic:**
1. **Card Drawing** - Randomly draw 3 cards from 78 tarot cards (22 Major Arcana + 56 Minor Arcana)
2. **Position Determination** - Determine upright/reversed position for each card (50% probability)
3. **Time Dimension** - Past card (historical influence), Present card (current situation), Future card (trend prediction)
4. **Comprehensive Interpretation** - Combine card meanings, positions, and time dimensions for comprehensive analysis

**Scoring Algorithm:**
```
Base Score = 50
+ Positive card bonus (0-15 points per card, max 45 points)
+ Upright position bonus (0-5 points per card, max 15 points)
- Negative card penalty (0-15 points per card, max 45 points)
- Reversed position penalty (0-5 points per card, max 15 points)
```

**Card Meanings:**
- **Major Arcana** - Represents major life events and turning points (higher weight)
- **Minor Arcana** - Represents daily life details and minor events (lower weight)
- **Upright** - Positive meaning, smooth development
- **Reversed** - Negative meaning, obstacles and challenges

---

### 4️⃣ Astrology Dice

**Core Logic:**
1. **Dice Rolling** - Simulate rolling 3 twelve-sided dice
   - First die: Planet (Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune, Pluto, North Node, South Node)
   - Second die: Zodiac (Aries, Taurus, Gemini, Cancer, Leo, Virgo, Libra, Scorpio, Sagittarius, Capricorn, Aquarius, Pisces)
   - Third die: House (1st-12th house)
2. **Symbolic Interpretation** - Interpret based on planet, zodiac, and house combinations
3. **Fortune Analysis** - Analyze investment fortune based on astrological meanings

**Scoring Algorithm:**
```
Base Score = 50
+ Auspicious planet bonus (Jupiter +20, Venus +15, Sun +10)
+ Favorable zodiac bonus (0-15 points)
+ Beneficial house bonus (2nd house +15, 8th house +10, 11th house +10)
- Inauspicious planet penalty (Saturn -20, Mars -15, Pluto -10)
- Unfavorable zodiac penalty (0-15 points)
```

**Planet Meanings:**
- **Jupiter** - Expansion, luck, wealth (most auspicious)
- **Venus** - Harmony, beauty, value (auspicious)
- **Sun** - Vitality, confidence, success (relatively auspicious)
- **Saturn** - Restriction, pressure, delay (inauspicious)
- **Mars** - Conflict, impulse, risk (relatively inauspicious)

---

## 🤖 Telegram Bot Features

### 📱 Core Functions

#### 1. Smart Address Recognition
- **Multi-chain Support** - Automatically identify Solana (44 characters) and EVM (42 characters starting with 0x) addresses
- **Format Validation** - Strict address format validation to prevent invalid queries
- **Fuzzy Matching** - Extract contract addresses from user messages

#### 2. Divination Query
- **One-click Query** - Send contract address to get complete mystical analysis report
- **Detailed Report** - Include four divination results, comprehensive score, and rating
- **Web Link** - Provide detailed report page link for easy sharing and saving

#### 3. Tarot Card Drawing
- **Interactive Experience** - Simulate real tarot card drawing process
- **Random Drawing** - Randomly draw 3 cards with upright/reversed positions
- **Detailed Interpretation** - Provide card meanings, position interpretations, and fortune analysis

#### 4. User Statistics
- **Query Count** - Record user query count and frequency
- **Usage Ranking** - Display top active users
- **Data Analysis** - Analyze user behavior patterns and popular tokens

### 🛡️ Security & Stability

#### 1. Rate Limiting Protection
- **User-level Limiting** - Each user limited to 10 queries per minute
- **Global Limiting** - System-wide limited to 100 queries per minute
- **Graceful Degradation** - Return friendly prompts when limit exceeded

#### 2. Error Handling
- **Exception Catching** - Comprehensive exception catching and logging
- **Retry Mechanism** - Automatically retry failed requests
- **Fallback Strategy** - Provide alternative solutions when services unavailable

#### 3. Webhook Monitoring
- **Health Check** - Regularly check webhook status
- **Automatic Recovery** - Automatically re-register webhook when failed
- **Log Recording** - Record all webhook events and errors

### 📊 Bot Commands

- `/start` - Start bot and display welcome message
- `/help` - Display help information and usage guide
- `/tarot` - Draw tarot cards
- `/stats` - View personal query statistics
- Send contract address directly - Get mystical analysis report

---

## 🔧 Core Implementation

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
