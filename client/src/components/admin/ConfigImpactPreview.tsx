import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { TrendingUp, TrendingDown, Minus, AlertCircle, Info } from "lucide-react";

interface ConfigImpactPreviewProps {
  newConfigs: Record<string, string>;
  sampleScore?: number;
}

/**
 * 配置影响预览组件
 * 显示配置变更对评分的预估影响
 */
export default function ConfigImpactPreview({ newConfigs, sampleScore = 50 }: ConfigImpactPreviewProps) {
  const [enabled, setEnabled] = useState(false);

  // 延迟启用查询，避免频繁请求
  useEffect(() => {
    const timer = setTimeout(() => {
      setEnabled(true);
    }, 500);
    return () => clearTimeout(timer);
  }, [newConfigs]);

  const { data: analysis, isLoading } = trpc.admin.analyzeConfigImpact.useQuery(
    { newConfigs, sampleScore },
    { enabled }
  );

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>配置影响分析</CardTitle>
          <CardDescription>分析中...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (!analysis || analysis.changes.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>配置影响分析</CardTitle>
          <CardDescription>没有检测到配置变更</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  // 影响等级颜色
  const getImpactLevelColor = (level: string) => {
    switch (level) {
      case "high":
        return "destructive";
      case "medium":
        return "default";
      case "low":
        return "secondary";
      default:
        return "secondary";
    }
  };

  // 影响方向图标
  const getImpactIcon = (impact: string) => {
    switch (impact) {
      case "positive":
        return <TrendingUp className="w-4 h-4 text-green-500" />;
      case "negative":
        return <TrendingDown className="w-4 h-4 text-red-500" />;
      default:
        return <Minus className="w-4 h-4 text-gray-500" />;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>配置影响分析</CardTitle>
        <CardDescription>{analysis.summary}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 评分预估 */}
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            <div className="flex items-center justify-between">
              <span>样本评分：{analysis.sampleScore} 分</span>
              <span className="font-medium">
                预估新评分：{analysis.estimatedScore} 分
                {analysis.scoreDelta !== 0 && (
                  <span className={analysis.scoreDelta > 0 ? "text-green-600" : "text-red-600"}>
                    {" "}({analysis.scoreDelta > 0 ? "+" : ""}{analysis.scoreDelta.toFixed(1)})
                  </span>
                )}
              </span>
            </div>
          </AlertDescription>
        </Alert>

        {/* 变更列表 */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium">配置变更详情</h4>
          <div className="space-y-2">
            {analysis.changes.map((change, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-3 rounded-lg border bg-card text-card-foreground"
              >
                <div className="flex items-center gap-3 flex-1">
                  {getImpactIcon(change.impact)}
                  <div className="flex-1">
                    <div className="text-sm font-medium">{change.description}</div>
                    <div className="text-xs text-muted-foreground">
                      {change.oldValue} → {change.newValue}
                      {change.changePercent !== 0 && (
                        <span className="ml-2">
                          ({change.changePercent > 0 ? "+" : ""}{change.changePercent.toFixed(1)}%)
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <Badge variant={getImpactLevelColor(change.impactLevel) as any}>
                  {change.impactLevel === "high" && "高影响"}
                  {change.impactLevel === "medium" && "中影响"}
                  {change.impactLevel === "low" && "低影响"}
                </Badge>
              </div>
            ))}
          </div>
        </div>

        {/* 整体影响等级 */}
        {analysis.impactLevel === "high" && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              检测到重大配置变更，建议仔细审查后再应用
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
