import { useRef } from "react";
import { useRoute } from "wouter";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import DivinationCard from "@/components/DivinationCard";
import HexagramDisplay from "@/components/HexagramDisplay";
import TarotCardDisplay from "@/components/TarotCardDisplay";
import ScoreGauge from "@/components/ScoreGauge";
import ExportImage from "@/components/ExportImage";
import { Button } from "@/components/ui/button";
import MiniPriceChart from "@/components/MiniPriceChart";

// K线图组件
function PriceChartSection({ contractAddress }: { contractAddress: string }) {
  const { data: priceHistoryData, isLoading } = trpc.history.getTokenPriceHistory.useQuery(
    { contractAddress },
    { staleTime: 5 * 60 * 1000, enabled: !!contractAddress }
  );

  if (isLoading) {
    return (
      <div className="h-[50px] flex items-center justify-center">
        <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!priceHistoryData?.prices || priceHistoryData.prices.length === 0) {
    return (
      <div className="h-[50px] flex items-center justify-center">
        <span className="text-xs text-muted-foreground">暂无价格数据</span>
      </div>
    );
  }

  return (
    <div className="w-full">
      <MiniPriceChart prices={priceHistoryData.prices} width={800} height={50} className="mx-auto" />
    </div>
  );
}

export default function Report() {
  const [, params] = useRoute("/report/:ca");
  const reportRef = useRef<HTMLDivElement>(null);

  // 使用 tRPC 查询获取报告数据
  const { data, isLoading, error } = trpc.divination.generateReport.useQuery(
    { contractAddress: params?.ca || "" },
    { enabled: !!params?.ca, retry: 1 }
  );

  if (isLoading) {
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
            {error?.message || "无法加载报告"}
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
      <div ref={reportRef} className="relative z-10 container py-8">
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
            <ExportImage
              targetRef={reportRef}
              filename={`LuckyScan-${data.token_info.symbol}`}
              data={data}
            />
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

          {/* 24小时价格走势 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="card-glow rounded-lg p-4 backdrop-blur-sm mt-6"
          >
            <h3 className="text-sm font-semibold text-muted-foreground mb-3">
              📈 24小时价格走势
            </h3>
            <PriceChartSection contractAddress={params?.ca || ""} />
          </motion.div>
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
                      体用关系
                    </p>
                    <p className="text-sm text-foreground/80">
                      {data.meihua.relationship}
                    </p>
                  </div>
                </div>
                <div className="p-4 bg-muted/30 rounded">
                  <p className="text-sm text-muted-foreground mb-2">
                    占星骰子
                  </p>
                  <p className="text-sm text-foreground/80">
                    {data.dice.planet.name_cn} · {data.dice.zodiac.name_cn} ·{" "}
                    {data.dice.house.name_cn}
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">
                    {data.dice.interpretation}
                  </p>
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
                ([key, value]: [string, any]) => (
                  <div key={key} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">
                        {key === "liuyao" && "六爱"}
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
            Powered by LuckyScan · 分数仅供参考，不构成投资建议
          </p>
        </motion.div>
      </div>
    </div>
  );
}
