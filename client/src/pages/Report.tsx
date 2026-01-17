import { useEffect, useState } from "react";
import { useRoute } from "wouter";
import { motion } from "framer-motion";
import { Loader2, Share2, Download } from "lucide-react";
import DivinationCard from "@/components/DivinationCard";
import HexagramDisplay from "@/components/HexagramDisplay";
import TarotCardDisplay from "@/components/TarotCardDisplay";
import ScoreGauge from "@/components/ScoreGauge";
import { Button } from "@/components/ui/button";

interface ReportData {
  token_info: {
    name: string;
    symbol: string;
    price: number;
    price_change_24h: number;
    market_cap: number;
    fdv: number;
    liquidity: number;
  };
  liuyao: {
    bengua: {
      name: string;
      lines: Array<{
        position: string;
        type: "阳" | "阴";
        moving: boolean;
        liuqin: string;
        wuxing: string;
        marker?: string;
      }>;
    };
  };
  meihua: {
    bengua: {
      name: string;
    };
  };
  tarot: Array<{
    name_cn: string;
    name_en: string;
    orientation: "正位" | "逆位";
    meaning: string;
    position: string;
  }>;
  dice: {
    planet: { name_cn: string };
    zodiac: { name_cn: string };
    house: { name_cn: string };
  };
  scores: {
    total_score: number;
    level: string;
    individual_scores: {
      liuyao: { score: number; level: string };
      meihua: { score: number; level: string };
      tarot: { score: number; level: string };
      dice: { score: number; level: string };
    };
  };
}

export default function Report() {
  const [, params] = useRoute("/report/:ca");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ReportData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.ca) return;

    // 模拟数据加载
    const loadReport = async () => {
      try {
        setLoading(true);

        // 这里应该调用实际的 API
        // 现在使用模拟数据
        const mockData: ReportData = {
          token_info: {
            name: "$AOGSTR",
            symbol: "AOGSTR",
            price: 0.0002,
            price_change_24h: 5.2,
            market_cap: 500000,
            fdv: 1000000,
            liquidity: 50000,
          },
          liuyao: {
            bengua: {
              name: "泽水困",
              lines: [
                {
                  position: "初",
                  type: "阳",
                  moving: false,
                  liuqin: "父",
                  wuxing: "金",
                },
                {
                  position: "二",
                  type: "阴",
                  moving: false,
                  liuqin: "官",
                  wuxing: "水",
                },
                {
                  position: "三",
                  type: "阳",
                  moving: true,
                  liuqin: "财",
                  wuxing: "木",
                },
                {
                  position: "四",
                  type: "阴",
                  moving: false,
                  liuqin: "兄",
                  wuxing: "火",
                },
                {
                  position: "五",
                  type: "阳",
                  moving: false,
                  liuqin: "子",
                  wuxing: "土",
                  marker: "世",
                },
                {
                  position: "上",
                  type: "阴",
                  moving: false,
                  liuqin: "孙",
                  wuxing: "金",
                  marker: "应",
                },
              ],
            },
          },
          meihua: {
            bengua: {
              name: "乾为天",
            },
          },
          tarot: [
            {
              name_cn: "塔",
              name_en: "The Tower",
              orientation: "逆位",
              meaning: "避免灾难，延迟，改善",
              position: "过去",
            },
            {
              name_cn: "恶魔",
              name_en: "The Devil",
              orientation: "正位",
              meaning: "束缚，欲望，物质",
              position: "现状",
            },
            {
              name_cn: "星星",
              name_en: "The Star",
              orientation: "正位",
              meaning: "希望，灵感，精神",
              position: "未来",
            },
          ],
          dice: {
            planet: { name_cn: "木星" },
            zodiac: { name_cn: "双鱼" },
            house: { name_cn: "第五宫" },
          },
          scores: {
            total_score: 62,
            level: "中平",
            individual_scores: {
              liuyao: { score: 65, level: "中平" },
              meihua: { score: 55, level: "中平" },
              tarot: { score: 75, level: "吉" },
              dice: { score: 60, level: "中平" },
            },
          },
        };

        // 模拟网络延迟
        await new Promise((resolve) => setTimeout(resolve, 1500));
        setData(mockData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "加载失败");
      } finally {
        setLoading(false);
      }
    };

    loadReport();
  }, [params?.ca]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-accent mx-auto mb-4" />
          <p className="text-lg text-foreground">正在生成占卜报告...</p>
          <p className="text-sm text-muted-foreground mt-2">
            融合六爻、梅花、塔罗、骰子的智慧...
          </p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-lg text-destructive mb-4">
            {error || "无法加载报告"}
          </p>
          <Button onClick={() => window.history.back()}>返回</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background bg-grid">
      {/* 背景装饰 */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-secondary/5 rounded-full blur-3xl" />
      </div>

      {/* 主容器 */}
      <div className="relative z-10 container py-8">
        {/* 头部 */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-4xl font-bold glow-text mb-2">
                {data.token_info.symbol}
              </h1>
              <p className="text-muted-foreground">
                {data.token_info.name} 占卜分析报告
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={() => alert("分享功能开发中...")}
              >
                <Share2 className="w-4 h-4" />
                分享
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={() => alert("导出功能开发中...")}
              >
                <Download className="w-4 h-4" />
                导出
              </Button>
            </div>
          </div>

          {/* 代币信息卡 */}
          <div className="card-glow rounded-lg p-6 backdrop-blur-sm grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-muted-foreground mb-1">当前价格</p>
              <p className="text-2xl font-bold text-accent">
                ${data.token_info.price.toFixed(8)}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">24h 涨幅</p>
              <p
                className={`text-2xl font-bold ${
                  data.token_info.price_change_24h > 0
                    ? "text-green-400"
                    : "text-red-400"
                }`}
              >
                {data.token_info.price_change_24h > 0 ? "+" : ""}
                {data.token_info.price_change_24h.toFixed(2)}%
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">市值</p>
              <p className="text-2xl font-bold text-secondary">
                ${(data.token_info.market_cap / 1000000).toFixed(2)}M
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">流动性</p>
              <p className="text-2xl font-bold text-cyan-400">
                ${(data.token_info.liquidity / 1000).toFixed(2)}K
              </p>
            </div>
          </div>
        </motion.div>

        {/* 占卜分析区域 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {/* 左侧：六爻和梅花 */}
          <div className="lg:col-span-2 space-y-8">
            {/* 六爻排盘 */}
            <HexagramDisplay
              name={data.liuyao.bengua.name}
              lines={data.liuyao.bengua.lines}
              delay={0.2}
            />

            {/* 梅花易数 */}
            <DivinationCard
              title="梅花易数"
              icon="🌸"
              delay={0.4}
              className="min-h-[200px]"
            >
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-muted/30 rounded">
                    <p className="text-sm text-muted-foreground mb-2">本卦</p>
                    <p className="text-xl font-bold text-accent">
                      {data.meihua.bengua.name}
                    </p>
                  </div>
                  <div className="p-4 bg-muted/30 rounded">
                    <p className="text-sm text-muted-foreground mb-2">
                      占星骰子
                    </p>
                    <p className="text-sm text-foreground/80">
                      {data.dice.planet.name_cn} · {data.dice.zodiac.name_cn} ·{" "}
                      {data.dice.house.name_cn}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-foreground/70">
                  梅花易数根据当前时间生成卦象，结合体用关系和五行生克，提供时间维度的占卜分析。
                </p>
              </div>
            </DivinationCard>

            {/* 塔罗牌 */}
            <TarotCardDisplay cards={data.tarot} delay={0.6} />
          </div>

          {/* 右侧：评分面板 */}
          <div className="space-y-6">
            {/* 综合评分 */}
            <ScoreGauge
              score={data.scores.total_score}
              level={data.scores.level}
              delay={0.3}
            />

            {/* 各项评分 */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.8 }}
              className="card-glow rounded-lg p-6 backdrop-blur-sm space-y-4"
            >
              <h3 className="text-lg font-bold glow-text">各项评分</h3>
              {Object.entries(data.scores.individual_scores).map(
                ([key, value]) => (
                  <div key={key} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">
                        {key === "liuyao" && "六爻"}
                        {key === "meihua" && "梅花"}
                        {key === "tarot" && "塔罗"}
                        {key === "dice" && "骰子"}
                      </span>
                      <span className="text-sm font-bold text-accent">
                        {value.score}
                      </span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <motion.div
                        className="h-full bg-gradient-to-r from-accent to-secondary rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${value.score}%` }}
                        transition={{ duration: 0.8, delay: 0.9 + key.length * 0.1 }}
                      />
                    </div>
                  </div>
                )
              )}
            </motion.div>

            {/* 免责声明 */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 1.2 }}
              className="text-xs text-muted-foreground p-4 bg-muted/20 rounded border border-border/50"
            >
              <p className="font-bold mb-2">⚠️ 免责声明</p>
              <p>
                本报告仅供参考，不构成投资建议。占卜结果基于传统方法和算法，不代表真实市场走势。使用本报告进行的任何投资决策所产生的后果，用户需自行承担。
              </p>
            </motion.div>
          </div>
        </div>

        {/* 页脚 */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 1.4 }}
          className="text-center py-8 border-t border-border/50"
        >
          <p className="text-sm text-muted-foreground">
            Powered by Luckyscan · 分数仅供参考，不构成投资建议
          </p>
        </motion.div>
      </div>
    </div>
  );
}
