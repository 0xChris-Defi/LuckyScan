import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { Loader2, Activity, Search } from "lucide-react";
import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import ReportDialogV2 from "@/components/ReportDialogV2";
import type { DivinationReport } from "@shared/divination-types";

export default function DashboardAnalyses() {
  const [selectedReport, setSelectedReport] = useState<DivinationReport | null>(null);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [scoreFilter, setScoreFilter] = useState<string>("all");
  const [ratingFilter, setRatingFilter] = useState<string>("all");
  const utils = trpc.useUtils();

  const { data: analyses, isLoading } = trpc.dashboard.getUserAnalyses.useQuery({
    limit: 100, // 增加limit以支持前端筛选
    offset: 0,
  });

  // 前端搜索和筛选逻辑
  const filteredAnalyses = useMemo(() => {
    if (!analyses) return [];

    return analyses.filter((analysis) => {
      // 搜索过滤（代币名称、符号、地址）
      const searchLower = searchQuery.toLowerCase();
      const matchesSearch =
        !searchQuery ||
        analysis.tokenName?.toLowerCase().includes(searchLower) ||
        analysis.tokenSymbol?.toLowerCase().includes(searchLower) ||
        analysis.contractAddress?.toLowerCase().includes(searchLower);

      // 评分过滤
      const matchesScore =
        scoreFilter === "all" ||
        (scoreFilter === "high" && (analysis.finalScore || 0) >= 60) ||
        (scoreFilter === "medium" && (analysis.finalScore || 0) >= 40 && (analysis.finalScore || 0) < 60) ||
        (scoreFilter === "low" && (analysis.finalScore || 0) < 40);

      // 等级过滤
      const matchesRating =
        ratingFilter === "all" || analysis.rating === ratingFilter;

      return matchesSearch && matchesScore && matchesRating;
    });
  }, [analyses, searchQuery, scoreFilter, ratingFilter]);

  const handleViewDetails = (reportDataJson: string) => {
    try {
      const reportData = JSON.parse(reportDataJson) as DivinationReport;
      setSelectedReport(reportData);
      setIsReportOpen(true);
    } catch (error) {
      console.error("[DashboardAnalyses] Failed to parse report data:", error);
    }
  };

  const getRatingColor = (rating: string | null) => {
    if (!rating) return "text-muted-foreground";
    switch (rating) {
      case "大吉":
        return "text-green-500";
      case "吉":
        return "text-green-400";
      case "中平":
        return "text-yellow-500";
      case "凶":
        return "text-orange-500";
      case "大凶":
        return "text-red-500";
      default:
        return "text-muted-foreground";
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">我的分析</h1>
          <p className="text-muted-foreground">
            查看热门代币分析记录（按查询次数排序）
          </p>
        </div>

        {/* 搜索和筛选区域 */}
        <Card>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* 搜索框 */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="搜索代币名称、符号或地址..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>

              {/* 评分筛选 */}
              <Select value={scoreFilter} onValueChange={setScoreFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="按评分筛选" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部评分</SelectItem>
                  <SelectItem value="high">高分 (≥60)</SelectItem>
                  <SelectItem value="medium">中等 (40-59)</SelectItem>
                  <SelectItem value="low">低分 (&lt;40)</SelectItem>
                </SelectContent>
              </Select>

              {/* 等级筛选 */}
              <Select value={ratingFilter} onValueChange={setRatingFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="按等级筛选" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部等级</SelectItem>
                  <SelectItem value="大吉">大吉</SelectItem>
                  <SelectItem value="吉">吉</SelectItem>
                  <SelectItem value="中平">中平</SelectItem>
                  <SelectItem value="凶">凶</SelectItem>
                  <SelectItem value="大凶">大凶</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* 结果统计 */}
            {analyses && (
              <div className="mt-4 text-sm text-muted-foreground">
                显示 {filteredAnalyses.length} / {analyses.length} 条记录
              </div>
            )}
          </CardContent>
        </Card>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        ) : filteredAnalyses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAnalyses.map((analysis) => (
              <Card key={analysis.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <CardTitle className="text-lg">
                    {analysis.tokenSymbol || "Unknown"}
                  </CardTitle>
                  <CardDescription className="truncate">
                    {analysis.tokenName || analysis.contractAddress}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">评分</span>
                    <span className="text-lg font-bold">
                      {analysis.finalScore || "N/A"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">等级</span>
                    <span className={`text-lg font-bold ${getRatingColor(analysis.rating)}`}>
                      {analysis.rating || "N/A"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">查询次数</span>
                    <span className="text-sm">
                      {analysis.queryCount || 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">分析时间</span>
                    <span className="text-sm">
                      {new Date(analysis.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <Button
                    onClick={() => {
                      if (analysis.reportData) {
                        handleViewDetails(analysis.reportData);
                      }
                    }}
                    className="w-full mt-2"
                    variant="outline"
                    disabled={!analysis.reportData}
                  >
                    查看详情
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="p-6">
            <div className="text-center py-12 text-muted-foreground">
              <Activity className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>
                {analyses && analyses.length > 0
                  ? "没有符合条件的分析记录"
                  : "暂无分析记录"}
              </p>
              <p className="text-sm mt-2">
                {analyses && analyses.length > 0
                  ? "尝试调整搜索或筛选条件"
                  : "返回首页开始分析代币"}
              </p>
            </div>
          </Card>
        )}

        <ReportDialogV2
          open={isReportOpen}
          onClose={() => {
            setIsReportOpen(false);
            setSelectedReport(null);
          }}
          data={selectedReport}
        />
      </div>
    </DashboardLayout>
  );
}
