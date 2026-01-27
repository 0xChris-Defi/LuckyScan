import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import RadarComparison from "@/components/RadarComparison";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { trpc } from "@/lib/trpc";
import { Loader2, Target, Info } from "lucide-react";
import { useMemo, useState } from "react";

export default function DashboardRadar() {
  const { user } = useAuth();
  const { data: analyses, isLoading } = trpc.dashboard.getUserAnalyses.useQuery({
    limit: 100,
    offset: 0,
  });

  const [selectedTokens, setSelectedTokens] = useState<string[]>([]);

  // 处理代币选择
  const handleTokenSelect = (contractAddress: string) => {
    setSelectedTokens((prev) => {
      if (prev.includes(contractAddress)) {
        return prev.filter((ca) => ca !== contractAddress);
      } else {
        if (prev.length >= 3) {
          alert("最多只能选择3个代币进行对比");
          return prev;
        }
        return [...prev, contractAddress];
      }
    });
  };

  // 清空选择
  const clearSelection = () => {
    setSelectedTokens([]);
  };

  // 准备RadarComparison组件需要的数据
  const comparisonData = useMemo(() => {
    if (!analyses) return [];

    // 如果没有选中代币，显示平均值
    if (selectedTokens.length === 0) {
      const totals = {
        liuyao: 0,
        meihua: 0,
        tarot: 0,
        dice: 0,
        final: 0,
      };
      let count = 0;

      analyses.forEach((analysis) => {
        if (
          analysis.liuyaoScore !== null &&
          analysis.meihuaScore !== null &&
          analysis.tarotScore !== null &&
          analysis.diceScore !== null &&
          analysis.finalScore !== null
        ) {
          totals.liuyao += analysis.liuyaoScore;
          totals.meihua += analysis.meihuaScore;
          totals.tarot += analysis.tarotScore;
          totals.dice += analysis.diceScore;
          totals.final += analysis.finalScore;
          count++;
        }
      });

      if (count === 0) return [];

      return [
        {
          tokenSymbol: "平均值",
          finalScore: Math.round(totals.final / count),
          liuyaoScore: Math.round(totals.liuyao / count),
          meihuaScore: Math.round(totals.meihua / count),
          tarotScore: Math.round(totals.tarot / count),
          diceScore: Math.round(totals.dice / count),
          level: "中平",
        },
      ];
    }

    // 返回选中代币的数据
    return analyses
      .filter((a) => selectedTokens.includes(a.contractAddress))
      .map((a) => ({
        tokenSymbol: a.tokenSymbol || a.tokenName || "未知",
        finalScore: a.finalScore || 0,
        liuyaoScore: a.liuyaoScore || 0,
        meihuaScore: a.meihuaScore || 0,
        tarotScore: a.tarotScore || 0,
        diceScore: a.diceScore || 0,
        level: a.rating || "中平", // 使用rating字段
      }));
  }, [analyses, selectedTokens]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* 页面标题 */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Target className="w-6 h-6 text-cyan-400" />
            <h1 className="text-2xl font-bold text-white">雷达分析</h1>
          </div>
          <p className="text-muted-foreground">选择最多3个代币进行多维度对比分析</p>
        </div>

        {/* 使用说明 */}
        <Card className="bg-card/50 border-border/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Info className="w-5 h-5 text-cyan-400" />
              使用说明
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>• 从下方列表中勾选代币（最多3个）进行雷达图对比</p>
            <p>• 雷达图展示代币在六爻、梅花、塔罗、骰子四个维度的评分</p>
            <p>• 详细对比表格显示每个代币的具体评分和评级</p>
            <p>• 未选择代币时，显示所有代币的平均评分作为基准</p>
          </CardContent>
        </Card>

        {/* 雷达对比图 */}
        {isLoading ? (
          <Card className="bg-card/50 border-border/50">
            <CardContent className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
            </CardContent>
          </Card>
        ) : comparisonData.length > 0 ? (
          <RadarComparison tokens={comparisonData} title="多维度雷达对比图" showTable={true} />
        ) : (
          <Card className="bg-card/50 border-border/50">
            <CardContent className="flex items-center justify-center py-20 text-muted-foreground">
              暂无数据，请先进行代币分析
            </CardContent>
          </Card>
        )}

        {/* 代币选择列表 */}
        <Card className="bg-card/50 border-border/50">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>选择代币</CardTitle>
                <CardDescription>
                  已选择 {selectedTokens.length} 个代币
                </CardDescription>
              </div>
              {selectedTokens.length > 0 && (
                <Button variant="outline" size="sm" onClick={clearSelection}>
                  清空选择
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />
              </div>
            ) : !analyses || analyses.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                暂无代币数据，请先进行代币分析
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {analyses.map((analysis) => (
                  <div
                    key={analysis.contractAddress}
                    className={`p-4 rounded-lg border transition-all cursor-pointer ${
                      selectedTokens.includes(analysis.contractAddress)
                        ? "bg-cyan-500/10 border-cyan-500/50"
                        : "bg-card/30 border-border/30 hover:border-border/50"
                    }`}
                    onClick={() => handleTokenSelect(analysis.contractAddress)}
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={selectedTokens.includes(analysis.contractAddress)}
                        onClick={(e) => e.stopPropagation()}
                        className="mt-1"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-white truncate">
                          {analysis.tokenSymbol || analysis.tokenName || "未知"}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {analysis.tokenName || analysis.contractAddress}
                        </div>
                        <div className="mt-2 flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">综合评分</span>
                          <span className="text-cyan-400 font-bold">{analysis.finalScore}</span>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">评级</span>
                          <span
                            className={`font-bold ${
                              analysis.level === "大吉" || analysis.level === "吉"
                                ? "text-green-400"
                                : analysis.level === "中平"
                                ? "text-yellow-400"
                                : analysis.level === "凶"
                                ? "text-orange-400"
                                : "text-red-400"
                            }`}
                          >
                            {analysis.level}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
