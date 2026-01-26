import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { Loader2, Activity } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import ReportDialogV2 from "@/components/ReportDialogV2";

export default function DashboardAnalyses() {
  const [selectedToken, setSelectedToken] = useState<string | null>(null);
  const [isReportOpen, setIsReportOpen] = useState(false);

  const { data: analyses, isLoading } = trpc.dashboard.getUserAnalyses.useQuery({
    limit: 20,
    offset: 0,
  });

  const handleViewDetails = (contractAddress: string) => {
    setSelectedToken(contractAddress);
    setIsReportOpen(true);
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

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        ) : analyses && analyses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {analyses.map((analysis) => (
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
                    onClick={() => handleViewDetails(analysis.contractAddress!)}
                    className="w-full mt-2"
                    variant="outline"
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
              <p>暂无分析记录</p>
              <p className="text-sm mt-2">
                返回首页开始分析代币
              </p>
            </div>
          </Card>
        )}

        {selectedToken && (
          <ReportDialogV2
            open={isReportOpen}
            onOpenChange={setIsReportOpen}
            contractAddress={selectedToken}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
