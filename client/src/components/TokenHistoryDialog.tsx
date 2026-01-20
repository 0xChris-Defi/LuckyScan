import React from "react";
import { trpc } from "@/lib/trpc";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Clock, TrendingUp, TrendingDown } from "lucide-react";
import { motion } from "framer-motion";

interface TokenHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contractAddress: string;
  tokenSymbol: string;
}

export default function TokenHistoryDialog({
  open,
  onOpenChange,
  contractAddress,
  tokenSymbol,
}: TokenHistoryDialogProps) {
  const { data, isLoading } = trpc.history.getTokenHistory.useQuery(
    { contractAddress },
    { enabled: open }
  );

  const getLevelColor = (level: string) => {
    if (level === "大吉") return "text-green-400";
    if (level === "吉") return "text-green-400";
    if (level === "中平") return "text-yellow-400";
    if (level === "凶") return "text-orange-400";
    return "text-red-400";
  };

  const getLevelBgColor = (level: string) => {
    if (level === "大吉") return "bg-green-500/10 border-green-500/20";
    if (level === "吉") return "bg-green-500/10 border-green-500/20";
    if (level === "中平") return "bg-yellow-500/10 border-yellow-500/20";
    if (level === "凶") return "bg-orange-500/10 border-orange-500/20";
    return "bg-red-500/10 border-red-500/20";
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // 计算评分趋势
  const getScoreTrend = (currentScore: number, previousScore: number | null) => {
    if (previousScore === null) return null;
    const diff = currentScore - previousScore;
    if (diff > 0) return { type: "up", value: `+${diff}` };
    if (diff < 0) return { type: "down", value: diff };
    return null;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto bg-background/95 backdrop-blur-sm border border-border/50">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-white">
            {tokenSymbol} 的查询历史
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Clock className="w-8 h-8 text-cyan-400 animate-spin" />
            <span className="ml-3 text-muted-foreground">加载中...</span>
          </div>
        ) : !data || data.records.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">暂无历史记录</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* 统计信息 */}
            <div className="grid grid-cols-3 gap-4 p-4 rounded-lg bg-muted/20 border border-border/30">
              <div className="text-center">
                <div className="text-sm text-muted-foreground mb-1">总查询次数</div>
                <div className="text-2xl font-bold text-cyan-400">{data.records.length}</div>
              </div>
              <div className="text-center">
                <div className="text-sm text-muted-foreground mb-1">最高评分</div>
                <div className="text-2xl font-bold text-green-400">
                  {Math.max(...data.records.map(r => r.totalScore))}
                </div>
              </div>
              <div className="text-center">
                <div className="text-sm text-muted-foreground mb-1">最低评分</div>
                <div className="text-2xl font-bold text-red-400">
                  {Math.min(...data.records.map(r => r.totalScore))}
                </div>
              </div>
            </div>

            {/* 时间线 */}
            <div className="space-y-3">
              <h3 className="text-lg font-bold text-white mb-4">查询时间线</h3>
              {data.records.map((record, index) => {
                const previousScore = index < data.records.length - 1 ? data.records[index + 1].totalScore : null;
                const trend = getScoreTrend(record.totalScore, previousScore);

                return (
                  <motion.div
                    key={record.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    className={`p-4 rounded-lg border ${getLevelBgColor(record.level)} hover:shadow-lg transition-all`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <Clock className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground">
                            {formatDate(record.createdAt.toString())}
                          </span>
                          {index === 0 && (
                            <span className="px-2 py-0.5 text-xs rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                              最新
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-cyan-400">
                            {record.totalScore}
                          </div>
                          <div className={`text-lg font-bold ${getLevelColor(record.level)}`}>
                            {record.level}
                          </div>
                          {trend && (
                            <div className={`flex items-center gap-1 text-sm ${
                              trend.type === "up" ? "text-green-400" : "text-red-400"
                            }`}>
                              {trend.type === "up" ? (
                                <TrendingUp className="w-4 h-4" />
                              ) : (
                                <TrendingDown className="w-4 h-4" />
                              )}
                              <span>{trend.value}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
