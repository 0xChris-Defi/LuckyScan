import React from "react";

interface OGImageProps {
  tokenSymbol: string;
  tokenName: string;
  tokenPrice: number;
  priceChange24h: number;
  finalScore: number;
  level: string;
  liuyaoScore: number;
  meihuaScore: number;
  tarotScore: number;
  diceScore: number;
  liuyaoOriginalName: string;
  liuyaoChangedName: string;
  liuyaoOriginalLines: string[];
  liuyaoChangedLines: string[];
  tarotCards: Array<{ name: string; position: string }>;
  astroPlanet: string;
  astroZodiac: string;
  astroHouse: string;
}

export default function OGImageTemplate(props: OGImageProps) {
  const {
    tokenSymbol,
    tokenName,
    tokenPrice,
    priceChange24h,
    finalScore,
    level,
    liuyaoScore,
    meihuaScore,
    tarotScore,
    diceScore,
    liuyaoOriginalName,
    liuyaoChangedName,
    liuyaoOriginalLines,
    liuyaoChangedLines,
    tarotCards,
    astroPlanet,
    astroZodiac,
    astroHouse,
  } = props;

  const priceChangeColor = priceChange24h >= 0 ? "#4ade80" : "#f87171";
  const priceChangeSign = priceChange24h >= 0 ? "+" : "";

  // 渲染卦象爻线
  const renderHexagramLines = (lines: string[], color: string) => {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {lines.map((line, i) => (
          <div key={i} style={{ display: "flex", justifyContent: "center" }}>
            {line === "yang" ? (
              <div style={{ width: "60px", height: "10px", background: color }} />
            ) : (
              <div style={{ display: "flex", gap: "12px" }}>
                <div style={{ width: "24px", height: "10px", background: "#888" }} />
                <div style={{ width: "24px", height: "10px", background: "#888" }} />
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div
      style={{
        width: "1200px",
        height: "630px",
        display: "flex",
        background: "#0a0a0a",
        color: "white",
        fontFamily: "Droid Sans Fallback",
      }}
    >
      {/* 左侧 */}
      <div style={{ width: "450px", padding: "20px", display: "flex", flexDirection: "column" }}>
        {/* 代币信息 */}
        <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "40px" }}>
          <div
            style={{
              width: "48px",
              height: "48px",
              background: "#8b5cf6",
              borderRadius: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "24px",
              fontWeight: "bold",
            }}
          >
            {tokenSymbol[0] || "?"}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: "24px", fontWeight: "bold" }}>{tokenSymbol}</div>
            <div style={{ fontSize: "14px", color: "#888" }}>{tokenName}</div>
          </div>
          <div style={{ marginLeft: "auto", display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <div style={{ fontSize: "20px", fontWeight: "bold" }}>${tokenPrice.toFixed(5)}</div>
            <div style={{ fontSize: "14px", color: priceChangeColor }}>
              {priceChangeSign}{priceChange24h.toFixed(2)}%
            </div>
          </div>
        </div>

        {/* 综合评分 */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: "60px" }}>
          <div style={{ fontSize: "24px", fontWeight: "bold", marginBottom: "20px" }}>综合评分</div>
          
          {/* 圆环 */}
          <div style={{ position: "relative", width: "200px", height: "200px", display: "flex", alignItems: "center", justifyContent: "center" }}>
            {/* 背景圆 */}
            <div style={{ position: "absolute", width: "200px", height: "200px", borderRadius: "50%", border: "20px solid #1a1a1a" }} />
            
            {/* 进度圆弧（简化为圆环） */}
            <div style={{ position: "absolute", width: "200px", height: "200px", borderRadius: "50%", border: "20px solid #fb923c", borderTopColor: "transparent", borderRightColor: "transparent", transform: `rotate(${finalScore * 3.6}deg)` }} />
            
            {/* 分数 */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{ fontSize: "80px", fontWeight: "bold", color: "#06b6d4" }}>{finalScore}</div>
              <div style={{ fontSize: "32px", fontWeight: "bold", color: "#fb923c" }}>{level}</div>
            </div>
          </div>

          {/* 分项评分 */}
          <div style={{ display: "flex", gap: "40px", marginTop: "40px" }}>
            {[
              { label: "六爻", score: liuyaoScore, color: "#dc2626" },
              { label: "梅花", score: meihuaScore, color: "#eab308" },
              { label: "塔罗", score: tarotScore, color: "#06b6d4" },
              { label: "骰子", score: diceScore, color: "#10b981" },
            ].map(({ label, score, color }) => (
              <div key={label} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <div style={{ fontSize: "20px", fontWeight: "bold", color }}>{score}</div>
                <div style={{ fontSize: "12px", color: "rgba(255,255,255,0.4)" }}>{label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* 品牌标语 */}
        <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ fontSize: "16px", fontWeight: "bold", color: "#06b6d4" }}>LuckyScan</div>
          <div style={{ fontSize: "12px", color: "rgba(255,255,255,0.2)" }}>融合古今智慧 · 分析加密未来</div>
        </div>
      </div>

      {/* 右侧 */}
      <div style={{ flex: 1, padding: "20px", display: "flex", flexDirection: "column", gap: "20px" }}>
        {/* 上半部分：六爻和梅花 */}
        <div style={{ display: "flex", gap: "20px", height: "285px" }}>
          {/* 六爻卦象 */}
          <div style={{ flex: 1, background: "#111", borderRadius: "12px", padding: "16px" }}>
            <div style={{ fontSize: "18px", fontWeight: "bold", marginBottom: "16px" }}>六爻卦象</div>
            <div style={{ display: "flex", gap: "40px", justifyContent: "center" }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
                <div style={{ fontSize: "14px", color: "#4ade80" }}>{liuyaoOriginalName}</div>
                {renderHexagramLines(liuyaoOriginalLines, "#facc15")}
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
                <div style={{ fontSize: "14px", color: "#06b6d4" }}>{liuyaoChangedName}</div>
                {renderHexagramLines(liuyaoChangedLines, "#facc15")}
              </div>
            </div>
          </div>

          {/* 梅花易数 */}
          <div style={{ flex: 1, background: "#111", borderRadius: "12px", padding: "16px" }}>
            <div style={{ fontSize: "18px", fontWeight: "bold", marginBottom: "16px" }}>梅花易数</div>
            <div style={{ display: "flex", gap: "20px", justifyContent: "center", flexWrap: "wrap" }}>
              {["本卦", "互卦", "变卦"].map((label) => (
                <div key={label} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
                  <div style={{ fontSize: "12px", color: "#888" }}>{label}</div>
                  {renderHexagramLines(Array(6).fill("yin"), "#888")}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 下半部分：塔罗牌和占星骰子 */}
        <div style={{ display: "flex", gap: "20px", height: "285px" }}>
          {/* 塔罗牌 */}
          <div style={{ flex: 1, background: "#111", borderRadius: "12px", padding: "16px" }}>
            <div style={{ fontSize: "18px", fontWeight: "bold", marginBottom: "16px" }}>塔罗牌</div>
            <div style={{ display: "flex", gap: "20px", justifyContent: "center" }}>
              {tarotCards.slice(0, 3).map((card, i) => (
                <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", width: "100px" }}>
                  <div style={{ width: "100px", height: "150px", background: "#0a0a0a", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "48px" }}>
                    🎴
                  </div>
                  <div style={{ fontSize: "12px", textAlign: "center" }}>{card.name}</div>
                  <div style={{ fontSize: "12px", color: "#4ade80" }}>{card.position}</div>
                </div>
              ))}
            </div>
          </div>

          {/* 占星骰子 */}
          <div style={{ flex: 1, background: "#111", borderRadius: "12px", padding: "16px" }}>
            <div style={{ fontSize: "18px", fontWeight: "bold", marginBottom: "16px" }}>占星骰子</div>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {[
                { label: "行星", value: astroPlanet },
                { label: "星座", value: astroZodiac },
                { label: "宫位", value: astroHouse },
              ].map(({ label, value }) => (
                <div key={label} style={{ display: "flex", justifyContent: "space-between", padding: "12px 16px", background: "#0a0a0a", borderRadius: "8px" }}>
                  <div style={{ fontSize: "13px", color: "#888" }}>{label}</div>
                  <div style={{ fontSize: "16px", fontWeight: "bold", color: "#06b6d4" }}>{value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
