import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Star, Trash2, TrendingUp, TrendingDown, Flame } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";

export default function Favorites() {
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();

  // 获取收藏列表
  const { data: favorites = [], isLoading } = trpc.favorites.list.useQuery();

  // 取消收藏mutation
  const removeFavoriteMutation = trpc.favorites.remove.useMutation({
    onSuccess: () => {
      utils.favorites.list.invalidate();
      toast.success("已取消收藏");
    },
    onError: (error) => {
      toast.error(`取消收藏失败: ${error.message}`);
    },
  });

  // 处理取消收藏
  const handleRemoveFavorite = (contractAddress: string, e: React.MouseEvent) => {
    e.stopPropagation(); // 防止触发卡片点击
    removeFavoriteMutation.mutate({ contractAddress });
  };

  // 处理点击代币卡片 - 跳转到首页并触发查询
  const handleTokenClick = (contractAddress: string) => {
    // 跳转到首页并传递CA参数
    setLocation(`/?ca=${encodeURIComponent(contractAddress)}`);
  };

  // 获取评级颜色
  const getRatingColor = (rating: string | null | undefined) => {
    if (!rating) return "text-muted-foreground";
    switch (rating) {
      case "大吉":
        return "text-green-500";
      case "吉":
        return "text-cyan-400";
      case "中平":
        return "text-yellow-400";
      case "凶":
        return "text-orange-400";
      case "大凶":
        return "text-red-500";
      default:
        return "text-muted-foreground";
    }
  };

  // 获取评级背景色
  const getRatingBgColor = (rating: string | null | undefined) => {
    if (!rating) return "bg-muted/30";
    switch (rating) {
      case "大吉":
        return "bg-green-500/20";
      case "吉":
        return "bg-cyan-400/20";
      case "中平":
        return "bg-yellow-400/20";
      case "凶":
        return "bg-orange-400/20";
      case "大凶":
        return "bg-red-500/20";
      default:
        return "bg-muted/30";
    }
  };

  return (
    <div className="min-h-screen bg-background bg-grid">
      {/* 背景装饰 */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-secondary/10 rounded-full blur-3xl" />
      </div>

      {/* 导航栏 */}
      <motion.nav
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 border-b border-border/50 backdrop-blur-sm sticky top-0"
      >
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setLocation("/")}
              className="text-2xl font-bold glow-text hover:opacity-80 transition-opacity"
            >
              ✨ LuckyScan
            </button>
          </div>
          <Button variant="outline" onClick={() => setLocation("/")}>
            返回首页
          </Button>
        </div>
      </motion.nav>

      {/* 主容器 */}
      <div className="relative z-10 container py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="flex items-center gap-3 mb-8">
            <Star className="w-8 h-8 text-yellow-400 fill-yellow-400" />
            <h1 className="text-4xl font-bold glow-text">我的收藏</h1>
          </div>

          {isLoading ? (
            <div className="text-center py-16">
              <div className="inline-block w-8 h-8 border-4 border-accent border-t-transparent rounded-full animate-spin" />
              <p className="mt-4 text-muted-foreground">加载中...</p>
            </div>
          ) : favorites.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="text-center py-16"
            >
              <Star className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <h2 className="text-2xl font-bold mb-2 text-foreground">暂无收藏</h2>
              <p className="text-muted-foreground mb-6">
                在占卜报告中点击星星图标即可收藏代币
              </p>
              <Button onClick={() => setLocation("/")}>
                开始占卜
              </Button>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {favorites.map((favorite, index) => (
                <motion.div
                  key={favorite.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                >
                  <Card
                    className="p-6 card-glow backdrop-blur-sm hover:shadow-lg hover:shadow-accent/20 transition-all cursor-pointer group"
                    onClick={() => handleTokenClick(favorite.contractAddress)}
                  >
                    {/* 代币信息 */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-xl font-bold text-foreground truncate">
                            {favorite.tokenSymbol || "未知代币"}
                          </h3>
                          {favorite.divinationData && (
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <Flame className="w-3 h-3" />
                              {favorite.divinationData.queryCount}
                            </span>
                          )}
                        </div>
                        {favorite.tokenName && (
                          <p className="text-sm text-muted-foreground truncate">
                            {favorite.tokenName}
                          </p>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-yellow-400 hover:text-red-500 hover:bg-transparent"
                        onClick={(e) => handleRemoveFavorite(favorite.contractAddress, e)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>

                    {/* 合约地址 */}
                    <div className="mb-4 p-2 bg-muted/30 rounded text-xs font-mono truncate">
                      {favorite.contractAddress}
                    </div>

                    {/* 占卜数据 */}
                    {favorite.divinationData ? (
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div
                            className={`text-3xl font-bold ${getRatingColor(
                              favorite.divinationData.rating
                            )}`}
                          >
                            {favorite.divinationData.finalScore}
                          </div>
                          <div className="text-sm">
                            <div className="text-muted-foreground">综合评分</div>
                            <div
                              className={`font-bold ${getRatingColor(
                                favorite.divinationData.rating
                              )}`}
                            >
                              {favorite.divinationData.rating}
                            </div>
                          </div>
                        </div>
                        <div
                          className={`px-3 py-1 rounded-full ${getRatingBgColor(
                            favorite.divinationData.rating
                          )} ${getRatingColor(favorite.divinationData.rating)}`}
                        >
                          点击查看详情
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-2 text-muted-foreground text-sm">
                        暂无占卜数据
                      </div>
                    )}

                    {/* 收藏时间 */}
                    <div className="mt-4 pt-4 border-t border-border/50 text-xs text-muted-foreground">
                      收藏于 {new Date(favorite.createdAt).toLocaleString("zh-CN")}
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
