import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import { motion } from "framer-motion";
import { Clock, Trash2, TrendingUp, TrendingDown, Minus, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import ReportDialogV2 from "@/components/ReportDialogV2";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { useLocation } from "wouter";
import type { DivinationReport } from "@shared/divination-types";

export default function History() {
  const { user, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [selectedReport, setSelectedReport] = useState<DivinationReport | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  // 获取历史记录列表
  const { data, isLoading, refetch } = trpc.history.getHistory.useQuery(
    { limit: 50, offset: 0 },
    { enabled: isAuthenticated }
  );

  // 删除历史记录 mutation
  const deleteMutation = trpc.history.deleteHistory.useMutation({
    onSuccess: () => {
      refetch();
    },
  });

  const handleViewReport = (reportDataJson: string) => {
    try {
      const reportData = JSON.parse(reportDataJson) as DivinationReport;
      setSelectedReport(reportData);
      setDialogOpen(true);
    } catch (error) {
      console.error("Failed to parse report data:", error);
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("确定要删除这条记录吗？")) {
      deleteMutation.mutate({ id });
    }
  };

  const getLevelColor = (level: string) => {
    if (level === "大吉") return "text-green-400";
    if (level === "吉") return "text-green-400";
    if (level === "中平") return "text-yellow-400";
    if (level === "凶") return "text-orange-400";
    return "text-red-400";
  };

  const getLevelBgColor = (level: string) => {
    if (level === "大吉") return "bg-green-500/20 border-green-500/30";
    if (level === "吉") return "bg-green-500/20 border-green-500/30";
    if (level === "中平") return "bg-yellow-500/20 border-yellow-500/30";
    if (level === "凶") return "bg-orange-500/20 border-orange-500/30";
    return "bg-red-500/20 border-red-500/30";
  };

  // 未登录状态
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-white mb-4">请先登录</h2>
          <p className="text-muted-foreground mb-6">
            登录后即可查看您的占卜历史记录
          </p>
          <Button
            onClick={() => (window.location.href = getLoginUrl())}
            className="bg-cyan-500 hover:bg-cyan-600"
          >
            立即登录
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* 导航栏 */}
      <motion.nav
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="border-b border-border/50 backdrop-blur-sm sticky top-0 z-10 bg-background/80"
      >
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLocation("/")}
              className="text-muted-foreground hover:text-white"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              返回首页
            </Button>
            <div className="text-2xl font-bold glow-text">📜 历史记录</div>
          </div>
          <div className="text-sm text-muted-foreground">
            {user?.name || "用户"}
          </div>
        </div>
      </motion.nav>

      {/* 主内容 */}
      <div className="container py-8">
        {isLoading ? (
          <div className="text-center py-20">
            <div className="inline-block w-8 h-8 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-muted-foreground mt-4">加载中...</p>
          </div>
        ) : data?.records.length === 0 ? (
          <div className="text-center py-20">
            <Clock className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-bold text-white mb-2">暂无历史记录</h3>
            <p className="text-muted-foreground mb-6">
              开始您的第一次占卜查询吧！
            </p>
            <Button
              onClick={() => setLocation("/")}
              className="bg-cyan-500 hover:bg-cyan-600"
            >
              开始占卜
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data?.records.map((record, index) => (
              <motion.div
                key={record.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                className={`card-glow rounded-lg p-4 backdrop-blur-sm border ${getLevelBgColor(record.level)} hover:shadow-lg hover:shadow-cyan-500/20 transition-all cursor-pointer`}
                onClick={() => handleViewReport(record.reportData)}
              >
                {/* 代币信息 */}
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      {record.tokenSymbol}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {record.tokenName}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-cyan-400">
                      {record.totalScore}
                    </div>
                    <div className={`text-sm font-bold ${getLevelColor(record.level)}`}>
                      {record.level}
                    </div>
                  </div>
                </div>

                {/* 时间和操作 */}
                <div className="flex items-center justify-between text-xs text-muted-foreground border-t border-border/30 pt-3">
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(record.createdAt).toLocaleString("zh-CN", {
                      month: "numeric",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-red-400 hover:text-red-300 hover:bg-red-500/20"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(record.id);
                    }}
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* 报告弹窗 */}
      <ReportDialogV2
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false);
          setSelectedReport(null);
        }}
        data={selectedReport}
      />
    </div>
  );
}
