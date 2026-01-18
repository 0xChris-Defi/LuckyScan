/**
 * 可分享的报告组件
 * 专门为社交媒体分享优化的长图布局
 */

interface ShareableReportProps {
  data: {
    token_info: {
      symbol: string;
      name: string;
      price: number;
      price_change_24h: number;
      market_cap: number;
      liquidity: number;
    };
    liuyao: {
      bengua: {
        name: string;
        lines: Array<{
          position: string;
          type: string;
          moving: boolean;
          liuqin: string;
          wuxing: string;
          dizhi: string;
          marker?: string;
        }>;
      };
    };
    meihua: {
      bengua: { name: string; wuxing: string };
      relationship: string;
    };
    tarot: Array<{
      name_cn: string;
      orientation: string;
      meaning: string;
      position: string;
    }>;
    dice: {
      planet: { name_cn: string };
      zodiac: { name_cn: string };
      house: { name_cn: string };
      interpretation: string;
    };
    scores: {
      total_score: number;
      level: string;
      individual_scores: Record<string, { score: number; level: string }>;
    };
  };
}

export default function ShareableReport({ data }: ShareableReportProps) {
  return (
    <div className="w-[800px] bg-gradient-to-b from-background via-background to-background/95 text-foreground">
      {/* 头部 */}
      <div className="p-8 border-b border-border/50">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-5xl font-bold glow-text mb-2">
              {data.token_info.symbol}
            </h1>
            <p className="text-xl text-muted-foreground">
              {data.token_info.name}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-muted-foreground mb-1">综合评分</p>
            <div className="text-6xl font-bold text-accent">
              {data.scores.total_score}
            </div>
            <p className="text-2xl font-bold mt-2" style={{
              color: data.scores.level === "大吉" || data.scores.level === "吉" ? "#00ff00" :
                     data.scores.level === "中平" ? "#ffff00" :
                     data.scores.level === "凶" ? "#ff9900" : "#ff0000"
            }}>
              {data.scores.level}
            </p>
          </div>
        </div>

        {/* 代币信息 */}
        <div className="grid grid-cols-4 gap-4">
          <div className="p-4 bg-muted/30 rounded">
            <p className="text-sm text-muted-foreground mb-1">当前价格</p>
            <p className="text-xl font-bold text-accent">
              ${data.token_info.price.toFixed(8)}
            </p>
          </div>
          <div className="p-4 bg-muted/30 rounded">
            <p className="text-sm text-muted-foreground mb-1">24h 涨幅</p>
            <p
              className={`text-xl font-bold ${
                data.token_info.price_change_24h > 0
                  ? "text-green-400"
                  : "text-red-400"
              }`}
            >
              {data.token_info.price_change_24h > 0 ? "+" : ""}
              {data.token_info.price_change_24h.toFixed(2)}%
            </p>
          </div>
          <div className="p-4 bg-muted/30 rounded">
            <p className="text-sm text-muted-foreground mb-1">市值</p>
            <p className="text-xl font-bold text-secondary">
              ${(data.token_info.market_cap / 1000000).toFixed(2)}M
            </p>
          </div>
          <div className="p-4 bg-muted/30 rounded">
            <p className="text-sm text-muted-foreground mb-1">流动性</p>
            <p className="text-xl font-bold text-cyan-400">
              ${(data.token_info.liquidity / 1000).toFixed(2)}K
            </p>
          </div>
        </div>
      </div>

      {/* 占卜分析 */}
      <div className="p-8 space-y-6">
        {/* 六爻 */}
        <div className="p-6 bg-muted/20 rounded-lg border border-border/50">
          <h3 className="text-2xl font-bold glow-text mb-4">六爻排盘</h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-3xl font-bold text-accent mb-2">
                {data.liuyao.bengua.name}
              </p>
              <div className="flex gap-2">
                {data.liuyao.bengua.lines.map((line, idx) => (
                  <div key={idx} className="text-center">
                    <div className={`w-12 h-3 rounded ${line.type === "阳" ? "bg-accent" : "bg-muted"} ${line.moving ? "animate-pulse" : ""}`} />
                    <p className="text-xs text-muted-foreground mt-1">{line.position}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">评分</p>
              <p className="text-4xl font-bold text-accent">
                {data.scores.individual_scores.liuyao.score}
              </p>
            </div>
          </div>
        </div>

        {/* 梅花易数 */}
        <div className="p-6 bg-muted/20 rounded-lg border border-border/50">
          <h3 className="text-2xl font-bold glow-text mb-4">梅花易数</h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-3xl font-bold text-accent mb-2">
                {data.meihua.bengua.name}
              </p>
              <p className="text-lg text-muted-foreground">
                {data.meihua.relationship}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">评分</p>
              <p className="text-4xl font-bold text-accent">
                {data.scores.individual_scores.meihua.score}
              </p>
            </div>
          </div>
        </div>

        {/* 塔罗牌 */}
        <div className="p-6 bg-muted/20 rounded-lg border border-border/50">
          <h3 className="text-2xl font-bold glow-text mb-4">塔罗牌</h3>
          <div className="grid grid-cols-3 gap-4 mb-4">
            {data.tarot.map((card, idx) => (
              <div key={idx} className="text-center p-4 bg-muted/30 rounded">
                <p className="text-sm text-muted-foreground mb-2">{card.position}</p>
                <p className="text-xl font-bold text-accent mb-1">{card.name_cn}</p>
                <p className="text-sm text-muted-foreground">{card.orientation}</p>
              </div>
            ))}
          </div>
          <div className="text-right">
            <p className="text-sm text-muted-foreground">评分</p>
            <p className="text-4xl font-bold text-accent">
              {data.scores.individual_scores.tarot.score}
            </p>
          </div>
        </div>

        {/* 占星骰子 */}
        <div className="p-6 bg-muted/20 rounded-lg border border-border/50">
          <h3 className="text-2xl font-bold glow-text mb-4">占星骰子</h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold text-accent mb-2">
                {data.dice.planet.name_cn} · {data.dice.zodiac.name_cn} · {data.dice.house.name_cn}
              </p>
              <p className="text-sm text-muted-foreground">
                {data.dice.interpretation}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">评分</p>
              <p className="text-4xl font-bold text-accent">
                {data.scores.individual_scores.dice.score}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 页脚 */}
      <div className="p-8 border-t border-border/50 text-center">
        <div className="flex items-center justify-center gap-2 mb-4">
          <span className="text-3xl">✨</span>
          <span className="text-2xl font-bold glow-text">LuckyScan</span>
        </div>
        <p className="text-sm text-muted-foreground mb-2">
          加密货币玄学分析平台
        </p>
        <p className="text-xs text-muted-foreground">
          融合古今智慧 · 分析加密未来
        </p>
        <p className="text-xs text-muted-foreground mt-4">
          ⚠️ 本报告仅供参考，不构成投资建议
        </p>
      </div>
    </div>
  );
}
