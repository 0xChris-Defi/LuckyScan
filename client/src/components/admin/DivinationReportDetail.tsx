import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface DivinationReportDetailProps {
  reportData: string; // JSON string
}

/**
 * 占卜报告详情展示组件
 * 解析并美化显示六爻、梅花、塔罗、骰子的详细信息
 */
export default function DivinationReportDetail({ reportData }: DivinationReportDetailProps) {
  let report: any;
  try {
    report = JSON.parse(reportData);
  } catch (e) {
    return (
      <div className="text-red-500">
        无法解析报告数据
      </div>
    );
  }

  const { liuyao, meihua, tarot, dice } = report;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* 六爻卦象 */}
      {liuyao && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">六爻卦象</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <div className="text-sm font-medium text-muted-foreground mb-1">本卦</div>
              <div className="text-lg font-semibold">{liuyao.originalHexagram?.name || "-"}</div>
              {liuyao.originalHexagram?.lines && (
                <div className="mt-2 space-y-1 font-mono text-xs">
                  {liuyao.originalHexagram.lines.map((line: any, idx: number) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="w-16">{line.relation}</span>
                      <span style={{ color: getElementColor(line.element) }}>
                        {line.branch}{line.element}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            {liuyao.changingHexagram && (
              <div>
                <div className="text-sm font-medium text-muted-foreground mb-1">变卦</div>
                <div className="text-lg font-semibold">{liuyao.changingHexagram.name || "-"}</div>
              </div>
            )}

            <div className="pt-2 border-t">
              <div className="text-sm">
                <span className="text-muted-foreground">评分：</span>
                <span className="font-semibold text-green-600">{liuyao.score || 0}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 梅花易数 */}
      {meihua && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">梅花易数</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-xs text-muted-foreground">本卦</div>
                <div className="font-semibold">{meihua.originalHexagram?.name || "-"}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">互卦</div>
                <div className="font-semibold">{meihua.mutualHexagram?.name || "-"}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">变卦</div>
                <div className="font-semibold">{meihua.changingHexagram?.name || "-"}</div>
              </div>
            </div>

            <div>
              <div className="text-sm text-muted-foreground">体用关系</div>
              <div className="text-sm">
                体卦：{meihua.tiGua?.name || "-"} ({meihua.tiGua?.element || "-"})
                <br />
                用卦：{meihua.yongGua?.name || "-"} ({meihua.yongGua?.element || "-"})
              </div>
            </div>

            <div className="pt-2 border-t">
              <div className="text-sm">
                <span className="text-muted-foreground">评分：</span>
                <span className="font-semibold text-green-600">{meihua.score || 0}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 塔罗牌 */}
      {tarot && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">塔罗牌</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {tarot.cards && tarot.cards.length > 0 && (
              <div className="space-y-2">
                {tarot.cards.map((card: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between p-2 bg-muted/30 rounded">
                    <div>
                      <div className="text-xs text-muted-foreground">
                        {idx === 0 ? "过去" : idx === 1 ? "现在" : "未来"}
                      </div>
                      <div className="font-medium">{card.name || "-"}</div>
                    </div>
                    <div className={`text-xs px-2 py-1 rounded ${
                      card.reversed ? "bg-orange-100 text-orange-800" : "bg-green-100 text-green-800"
                    }`}>
                      {card.reversed ? "逆位" : "正位"}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 border-t">
              <div className="text-sm">
                <span className="text-muted-foreground">评分：</span>
                <span className="font-semibold text-green-600">{tarot.score || 0}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 占星骰子 */}
      {dice && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">占星骰子</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-xs text-muted-foreground">行星</div>
                <div className="font-semibold">{dice.planet || "-"}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">星座</div>
                <div className="font-semibold">{dice.zodiac || "-"}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">宫位</div>
                <div className="font-semibold">{dice.house || "-"}</div>
              </div>
            </div>

            <div className="pt-2 border-t">
              <div className="text-sm">
                <span className="text-muted-foreground">评分：</span>
                <span className="font-semibold text-green-600">{dice.score || 0}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 综合评分 */}
      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle className="text-base">综合评分</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div>
              <div className="text-3xl font-bold text-green-600">
                {report.finalScore || 0}
              </div>
              <div className="text-sm text-muted-foreground">总分</div>
            </div>
            <div className="flex-1">
              <div className="text-lg font-semibold">{report.rating || "-"}</div>
              <div className="text-sm text-muted-foreground">评级</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// 五行颜色映射
function getElementColor(element: string): string {
  const colors: Record<string, string> = {
    "木": "#22c55e", // green-500
    "火": "#ef4444", // red-500
    "土": "#f59e0b", // amber-500
    "金": "#eab308", // yellow-500
    "水": "#3b82f6", // blue-500
  };
  return colors[element] || "#6b7280"; // gray-500
}
