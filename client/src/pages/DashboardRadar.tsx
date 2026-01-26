import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { trpc } from "@/lib/trpc";
import { Loader2, Target, Info } from "lucide-react";
import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { useMemo, useState } from "react";

export default function DashboardRadar() {
  const { user } = useAuth();
  const { data: analyses, isLoading } = trpc.dashboard.getUserAnalyses.useQuery({
    limit: 100,
    offset: 0,
  });

  const [selectedTokens, setSelectedTokens] = useState<string[]>([]);

  // 计算平均雷达数据
  const averageRadarData = useMemo(() => {
    if (!analyses || analyses.length === 0) return [];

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
        dimension: "六爻",
        平均值: Math.round(totals.liuyao / count),
      },
      {
        dimension: "梅花",
        平均值: Math.round(totals.meihua / count),
      },
      {
        dimension: "塔罗",
        平均值: Math.round(totals.tarot / count),
      },
      {
        dimension: "骰子",
        平均值: Math.round(totals.dice / count),
      },
      {
        dimension: "综合",
        平均值: Math.round(totals.final / count),
      },
    ];
  }, [analyses]);

  // 计算选中代币的雷达数据
  const selectedTokensRadarData = useMemo(() => {
    if (!analyses || selectedTokens.length === 0) return averageRadarData;

    const selectedAnalyses = analyses.filter((a) =>
      selectedTokens.includes(a.contractAddress)
    );

    if (selectedAnalyses.length === 0) return averageRadarData;

    // 为每个维度创建数据点
    const dimensions = ["六爻", "梅花", "塔罗", "骰子", "综合"];
    const scoreKeys = ["liuyaoScore", "meihuaScore", "tarotScore", "diceScore", "finalScore"] as const;

    return dimensions.map((dimension, index) => {
      const dataPoint: any = { dimension };

      // 添加平均值
      const avgValue = averageRadarData[index]?.["平均值"] || 0;
      dataPoint["平均值"] = avgValue;

      // 添加每个选中代币的分数
      selectedAnalyses.forEach((analysis) => {
        const tokenName = analysis.tokenSymbol || analysis.tokenName || "Unknown";
        const score = analysis[scoreKeys[index]] || 0;
        dataPoint[tokenName] = score;
      });

      return dataPoint;
    });
  }, [analyses, selectedTokens, averageRadarData]);

  // 处理代币选择
  const handleTokenSelect = (contractAddress: string) => {
    setSelectedTokens((prev) => {
      if (prev.includes(contractAddress)) {
        return prev.filter((addr) => addr !== contractAddress);
      } else {
        // 最多选择3个
        if (prev.length >= 3) {
          return prev;
        }
        return [...prev, contractAddress];
      }
    });
  };

  // 清空选择
  const handleClearSelection = () => {
    setSelectedTokens([]);
  };

  // 雷达图颜色
  const RADAR_COLORS = [
    "hsl(var(--primary))",
    "#10b981", // green-500
    "#f59e0b", // amber-500
    "#8b5cf6", // violet-500
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* 页面标题 */}
        <div>
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
            <Target className="w-8 h-8" />
            雷达分析
          </h1>
          <p className="text-muted-foreground">
            选择最多3个代币进行多维度对比分析
          </p>
        </div>

        {/* 说明卡片 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info className="w-5 h-5" />
              使用说明
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>• 从下方代币列表中选择最多3个代币进行对比</p>
            <p>• 雷达图将显示每个代币在六爻、梅花、塔罗、骰子、综合五个维度的评分</p>
            <p>• 平均值曲线作为基准，帮助您快速识别代币的优势和劣势</p>
          </CardContent>
        </Card>

        {/* 雷达图 */}
        <Card>
          <CardHeader>
            <CardTitle>多维度雷达对比图</CardTitle>
            <CardDescription>
              {selectedTokens.length === 0
                ? "请从下方选择代币进行对比"
                : `已选择 ${selectedTokens.length} 个代币`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : selectedTokensRadarData.length > 0 ? (
              <ResponsiveContainer width="100%" height={500}>
                <RadarChart data={selectedTokensRadarData}>
                  <PolarGrid stroke="hsl(var(--border))" />
                  <PolarAngleAxis
                    dataKey="dimension"
                    tick={{ fill: "hsl(var(--foreground))", fontSize: 14 }}
                  />
                  <PolarRadiusAxis
                    angle={90}
                    domain={[0, 100]}
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                  <Legend />
                  {/* 平均值 */}
                  <Radar
                    name="平均值"
                    dataKey="平均值"
                    stroke={RADAR_COLORS[0]}
                    fill={RADAR_COLORS[0]}
                    fillOpacity={0.1}
                    strokeWidth={2}
                  />
                  {/* 选中的代币 */}
                  {selectedTokens.length > 0 &&
                    analyses
                      ?.filter((a) => selectedTokens.includes(a.contractAddress))
                      .map((analysis, index) => {
                        const tokenName = analysis.tokenSymbol || analysis.tokenName || "Unknown";
                        return (
                          <Radar
                            key={analysis.contractAddress}
                            name={tokenName}
                            dataKey={tokenName}
                            stroke={RADAR_COLORS[(index + 1) % RADAR_COLORS.length]}
                            fill={RADAR_COLORS[(index + 1) % RADAR_COLORS.length]}
                            fillOpacity={0.3}
                            strokeWidth={2}
                          />
                        );
                      })}
                </RadarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Target className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>暂无数据</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 代币选择列表 */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>选择代币</CardTitle>
                <CardDescription>
                  已选择 {selectedTokens.length} / 3 个代币
                </CardDescription>
              </div>
              {selectedTokens.length > 0 && (
                <Button variant="outline" size="sm" onClick={handleClearSelection}>
                  清空选择
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : analyses && analyses.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {analyses.map((analysis) => {
                  const isSelected = selectedTokens.includes(analysis.contractAddress);
                  const isDisabled = !isSelected && selectedTokens.length >= 3;

                  return (
                    <div
                      key={analysis.contractAddress}
                      className={`
                        p-4 border rounded-lg cursor-pointer transition-all
                        ${isSelected ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}
                        ${isDisabled ? "opacity-50 cursor-not-allowed" : ""}
                      `}
                      onClick={() => !isDisabled && handleTokenSelect(analysis.contractAddress)}
                    >
                      <div className="flex items-start gap-3">
                        <Checkbox
                          checked={isSelected}
                          disabled={isDisabled}
                          className="mt-1"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold truncate">
                            {analysis.tokenSymbol || analysis.tokenName || "Unknown"}
                          </div>
                          <div className="text-sm text-muted-foreground truncate">
                            {analysis.tokenName || analysis.contractAddress}
                          </div>
                          <div className="mt-2 flex items-center gap-4 text-xs">
                            <span className="text-muted-foreground">
                              评分: <span className="font-semibold text-foreground">{analysis.finalScore || 0}</span>
                            </span>
                            <span className={`
                              px-2 py-0.5 rounded
                              ${analysis.rating === "大吉" || analysis.rating === "吉" ? "bg-green-500/20 text-green-600" : ""}
                              ${analysis.rating === "中平" ? "bg-yellow-500/20 text-yellow-600" : ""}
                              ${analysis.rating === "凶" || analysis.rating === "大凶" ? "bg-red-500/20 text-red-600" : ""}
                            `}>
                              {analysis.rating || "未知"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <p>暂无代币数据</p>
                <p className="text-sm mt-2">
                  开始分析代币后，这里将显示可选择的代币列表
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
