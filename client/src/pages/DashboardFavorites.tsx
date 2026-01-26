import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { Loader2, Star, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import ReportDialogV2 from "@/components/ReportDialogV2";

export default function DashboardFavorites() {
  const [selectedToken, setSelectedToken] = useState<string | null>(null);
  const [isReportOpen, setIsReportOpen] = useState(false);

  const { data: favorites, isLoading } = trpc.favorites.list.useQuery();
  const removeFavorite = trpc.favorites.remove.useMutation();
  const utils = trpc.useUtils();

  const handleViewDetails = (contractAddress: string) => {
    setSelectedToken(contractAddress);
    setIsReportOpen(true);
  };

  const handleRemoveFavorite = async (contractAddress: string) => {
    try {
      await removeFavorite.mutateAsync({ contractAddress });
      // 刷新收藏列表
      utils.favorites.list.invalidate();
    } catch (error) {
      console.error("取消收藏失败:", error);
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
          <h1 className="text-3xl font-bold mb-2">收藏夹</h1>
          <p className="text-muted-foreground">
            管理您收藏的代币
          </p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        ) : favorites && favorites.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {favorites.map((favorite) => (
              <Card key={favorite.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">
                        {favorite.tokenSymbol || "Unknown"}
                      </CardTitle>
                      <CardDescription className="truncate">
                        {favorite.tokenName || favorite.contractAddress}
                      </CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveFavorite(favorite.contractAddress)}
                      disabled={removeFavorite.isPending}
                    >
                      {removeFavorite.isPending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4 text-muted-foreground hover:text-destructive" />
                      )}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {favorite.divinationData ? (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">评分</span>
                        <span className="text-lg font-bold">
                          {favorite.divinationData.finalScore || "N/A"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">等级</span>
                        <span className={`text-lg font-bold ${getRatingColor(favorite.divinationData.rating)}`}>
                          {favorite.divinationData.rating || "N/A"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">查询次数</span>
                        <span className="text-sm">
                          {favorite.divinationData.queryCount || 0}
                        </span>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      暂无分析数据
                    </p>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">收藏时间</span>
                    <span className="text-sm">
                      {new Date(favorite.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <Button
                    onClick={() => handleViewDetails(favorite.contractAddress)}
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
              <Star className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>暂无收藏</p>
              <p className="text-sm mt-2">
                在分析报告中点击收藏按钮，代币将显示在这里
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
