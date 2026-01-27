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
  const containerStyle: React.CSSProperties = {
    width: "750px",
    minWidth: "750px",
    maxWidth: "750px",
    backgroundColor: "#0a0a0a",
    color: "#ffffff",
    fontFamily: "system-ui, -apple-system, sans-serif",
    boxSizing: "border-box",
    overflow: "hidden",
  };

  const headerStyle: React.CSSProperties = {
    padding: "32px 24px",
    borderBottom: "1px solid rgba(255,255,255,0.1)",
  };

  const sectionStyle: React.CSSProperties = {
    padding: "24px",
  };

  const cardStyle: React.CSSProperties = {
    padding: "20px",
    backgroundColor: "rgba(255,255,255,0.03)",
    borderRadius: "12px",
    border: "1px solid rgba(255,255,255,0.1)",
    marginBottom: "16px",
  };

  const footerStyle: React.CSSProperties = {
    padding: "24px",
    borderTop: "1px solid rgba(255,255,255,0.1)",
    textAlign: "center",
  };

  return (
    <div style={containerStyle}>
      {/* 头部 */}
      <div style={headerStyle}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "24px" }}>
          <div>
            <h1 style={{ fontSize: "36px", fontWeight: "bold", color: "#00ff00", marginBottom: "8px", margin: 0 }}>
              {data.token_info.symbol}
            </h1>
            <p style={{ fontSize: "16px", color: "rgba(255,255,255,0.6)", margin: 0 }}>
              {data.token_info.name}
            </p>
          </div>
          <div style={{ textAlign: "right" }}>
            <p style={{ fontSize: "12px", color: "rgba(255,255,255,0.6)", margin: "0 0 4px 0" }}>综合评分</p>
            <div style={{ fontSize: "48px", fontWeight: "bold", color: "#00ff00", margin: 0 }}>
              {data.scores.total_score}
            </div>
            <p style={{ 
              fontSize: "20px", 
              fontWeight: "bold", 
              margin: "8px 0 0 0",
              color: data.scores.level === "大吉" || data.scores.level === "吉" ? "#00ff00" :
                     data.scores.level === "中平" ? "#ffff00" :
                     data.scores.level === "凶" ? "#ff9900" : "#ff0000"
            }}>
              {data.scores.level}
            </p>
          </div>
        </div>

        {/* 代币信息 */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          {[
            { label: "当前价格", value: `$${data.token_info.price.toFixed(8)}`, color: "#00ff00" },
            { label: "24h 涨幅", value: `${data.token_info.price_change_24h > 0 ? "+" : ""}${data.token_info.price_change_24h.toFixed(2)}%`, color: data.token_info.price_change_24h > 0 ? "#00ff00" : "#ff0000" },
            { label: "市值", value: `$${(data.token_info.market_cap / 1000000).toFixed(2)}M`, color: "#a855f7" },
            { label: "流动性", value: `$${(data.token_info.liquidity / 1000).toFixed(2)}K`, color: "#06b6d4" },
          ].map((item, idx) => (
            <div key={idx} style={{ padding: "16px", backgroundColor: "rgba(255,255,255,0.05)", borderRadius: "8px" }}>
              <p style={{ fontSize: "12px", color: "rgba(255,255,255,0.6)", margin: "0 0 4px 0" }}>{item.label}</p>
              <p style={{ fontSize: "16px", fontWeight: "bold", color: item.color, margin: 0 }}>{item.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 占卜分析 */}
      <div style={sectionStyle}>
        {/* 六爻 */}
        <div style={cardStyle}>
          <h3 style={{ fontSize: "20px", fontWeight: "bold", color: "#00ff00", margin: "0 0 16px 0" }}>
            🔮 六爻排盘
          </h3>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <p style={{ fontSize: "24px", fontWeight: "bold", color: "#00ff00", margin: 0 }}>
              {data.liuyao.bengua.name}
            </p>
            <div style={{ textAlign: "right" }}>
              <p style={{ fontSize: "12px", color: "rgba(255,255,255,0.6)", margin: 0 }}>评分</p>
              <p style={{ fontSize: "32px", fontWeight: "bold", color: "#00ff00", margin: 0 }}>
                {data.scores.individual_scores.liuyao.score}
              </p>
              <p style={{ fontSize: "14px", color: "rgba(255,255,255,0.8)", margin: 0 }}>
                ({data.scores.individual_scores.liuyao.level})
              </p>
            </div>
          </div>
        </div>

        {/* 梅花易数 */}
        <div style={cardStyle}>
          <h3 style={{ fontSize: "20px", fontWeight: "bold", color: "#00ff00", margin: "0 0 16px 0" }}>
            🌸 梅花易数
          </h3>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <p style={{ fontSize: "24px", fontWeight: "bold", color: "#00ff00", margin: "0 0 8px 0" }}>
                {data.meihua.bengua.name}
              </p>
              <p style={{ fontSize: "14px", color: "rgba(255,255,255,0.6)", margin: 0 }}>
                {data.meihua.relationship}
              </p>
            </div>
            <div style={{ textAlign: "right" }}>
              <p style={{ fontSize: "12px", color: "rgba(255,255,255,0.6)", margin: 0 }}>评分</p>
              <p style={{ fontSize: "32px", fontWeight: "bold", color: "#00ff00", margin: 0 }}>
                {data.scores.individual_scores.meihua.score}
              </p>
              <p style={{ fontSize: "14px", color: "rgba(255,255,255,0.8)", margin: 0 }}>
                ({data.scores.individual_scores.meihua.level})
              </p>
            </div>
          </div>
        </div>

        {/* 塔罗牌 */}
        <div style={cardStyle}>
          <h3 style={{ fontSize: "20px", fontWeight: "bold", color: "#00ff00", margin: "0 0 16px 0" }}>
            🃏 塔罗牌
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px", marginBottom: "12px" }}>
            {data.tarot.map((card, idx) => (
              <div key={idx} style={{ textAlign: "center", padding: "12px", backgroundColor: "rgba(255,255,255,0.05)", borderRadius: "8px" }}>
                <p style={{ fontSize: "11px", color: "rgba(255,255,255,0.6)", margin: "0 0 6px 0" }}>{card.position}</p>
                <p style={{ fontSize: "16px", fontWeight: "bold", color: "#00ff00", margin: "0 0 4px 0" }}>{card.name_cn}</p>
                <p style={{ fontSize: "12px", color: "rgba(255,255,255,0.6)", margin: 0 }}>{card.orientation}</p>
              </div>
            ))}
          </div>
          <div style={{ textAlign: "right" }}>
            <p style={{ fontSize: "12px", color: "rgba(255,255,255,0.6)", margin: 0 }}>评分</p>
            <p style={{ fontSize: "32px", fontWeight: "bold", color: "#00ff00", margin: 0 }}>
              {data.scores.individual_scores.tarot.score}
            </p>
            <p style={{ fontSize: "14px", color: "rgba(255,255,255,0.8)", margin: 0 }}>
              ({data.scores.individual_scores.tarot.level})
            </p>
          </div>
        </div>

        {/* 占星骰子 */}
        <div style={cardStyle}>
          <h3 style={{ fontSize: "20px", fontWeight: "bold", color: "#00ff00", margin: "0 0 16px 0" }}>
            🎲 占星骰子
          </h3>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: "18px", fontWeight: "bold", color: "#00ff00", margin: "0 0 8px 0" }}>
                {data.dice.planet.name_cn} · {data.dice.zodiac.name_cn} · {data.dice.house.name_cn}
              </p>
              <p style={{ fontSize: "12px", color: "rgba(255,255,255,0.6)", margin: 0, lineHeight: "1.5" }}>
                {data.dice.interpretation.slice(0, 60)}...
              </p>
            </div>
            <div style={{ textAlign: "right", marginLeft: "16px" }}>
              <p style={{ fontSize: "12px", color: "rgba(255,255,255,0.6)", margin: 0 }}>评分</p>
              <p style={{ fontSize: "32px", fontWeight: "bold", color: "#00ff00", margin: 0 }}>
                {data.scores.individual_scores.dice.score}
              </p>
              <p style={{ fontSize: "14px", color: "rgba(255,255,255,0.8)", margin: 0 }}>
                ({data.scores.individual_scores.dice.level})
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 页脚 */}
      <div style={footerStyle}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", marginBottom: "12px" }}>
          <span style={{ fontSize: "24px" }}>✨</span>
          <span style={{ fontSize: "20px", fontWeight: "bold", color: "#00ff00" }}>LuckyScan</span>
        </div>
        <p style={{ fontSize: "12px", color: "rgba(255,255,255,0.6)", margin: "0 0 8px 0" }}>
          加密货币玄学分析平台
        </p>
        <p style={{ fontSize: "11px", color: "rgba(255,255,255,0.5)", margin: 0 }}>
          融合古今智慧 · 分析加密未来
        </p>
        <p style={{ fontSize: "10px", color: "rgba(255,255,255,0.4)", margin: "12px 0 0 0" }}>
          ⚠️ 本报告仅供参考，不构成投资建议
        </p>
      </div>
    </div>
  );
}
