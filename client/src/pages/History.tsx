import React, { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { motion, AnimatePresence } from "framer-motion";
import { Clock, Trash2, ChevronLeft, BarChart3, List, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import ReportDialogV2 from "@/components/ReportDialogV2";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { useLocation } from "wouter";
import type { DivinationReport } from "@shared/divination-types";
import {
  LineChart,
  Line,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

export default function History() {
  const { user, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [selectedReport, setSelectedReport] = useState<DivinationReport | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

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
    if (compareMode) return; // 对比模式下不打开详情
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
      selectedIds.delete(id);
      setSelectedIds(new Set(selectedIds));
    }
  };

  const toggleSelect = (id: number) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      if (newSelected.size >= 5) {
        alert("最多只能选择5个代币进行对比");
        return;
      }
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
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

  // 准备对比数据
  const compareData = useMemo(() => {
    if (!data?.records || selectedIds.size === 0) return null;

    const selected = data.records.filter((r) => selectedIds.has(r.id));
    
    // 雷达图数据
    const radarData = selected.map((record) => {
      const report = JSON.parse(record.reportData) as DivinationReport;
      return {
        name: record.tokenSymbol,
        六爻: report.scores.individual_scores.liuyao.score,
        梅花: report.scores.individual_scores.meihua.score,
        塔罗: report.scores.individual_scores.tarot.score,
        骰子: report.scores.individual_scores.dice.score,
      };
    });

    // 按代币分组的趋势数据
    const trendByToken = new Map<string, Array<{ time: string; score: number }>>();
    data.records.forEach((record) => {
      const key = record.contractAddress;
      if (!trendByToken.has(key)) {
        trendByToken.set(key, []);
      }
      trendByToken.get(key)!.push({
        time: new Date(record.createdAt).toLocaleDateString("zh-CN", {
          month: "numeric",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
        score: record.totalScore,
      });
    });

    // 选中代币的趋势数据
    const trendData = selected
      .filter((r) => {
        const records = trendByToken.get(r.contractAddress);
        return records && records.length > 1; // 只显示有多条记录的代币
      })
      .map((record) => ({
        symbol: record.tokenSymbol,
        data: trendByToken.get(record.contractAddress)!.reverse(), // 按时间正序
      }));

    return { radarData, trendData, selected };
  }, [data, selectedIds]);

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
          <div className="flex items-center gap-4">
            <Button
              variant={compareMode ? "default" : "ghost"}
              size="sm"
              onClick={() => {
                setCompareMode(!compareMode);
                if (compareMode) {
                  setSelectedIds(new Set());
                }
              }}
              className={compareMode ? "bg-cyan-500 hover:bg-cyan-600" : ""}
            >
              {compareMode ? <List className="w-4 h-4 mr-2" /> : <BarChart3 className="w-4 h-4 mr-2" />}
              {compareMode ? "列表模式" : "对比模式"}
            </Button>
            <div className="text-sm text-muted-foreground">
              {user?.name || "用户"}
            </div>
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
          <>
            {/* 对比模式提示 */}
            <AnimatePresence>
              {compareMode && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="mb-6 p-4 bg-cyan-500/10 border border-cyan-500/30 rounded-lg"
                >
                  <p className="text-sm text-cyan-400">
                    💡 已选择 {selectedIds.size} 个代币，最多可选择 5 个进行对比分析
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 对比图表区域 */}
            <AnimatePresence>
              {compareMode && compareData && selectedIds.size > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mb-8 space-y-6"
                >
                  {/* 雷达图对比 */}
                  {compareData.radarData.length > 0 && (
                    <div className="card-glow rounded-lg p-6 backdrop-blur-sm border border-border/50">
                      <h3 className="text-lg font-bold text-white mb-4">四维评分对比</h3>
                      <ResponsiveContainer width="100%" height={400}>
                        <RadarChart data={compareData.radarData[0] ? Object.keys(compareData.radarData[0]).filter(k => k !== 'name').map(key => {
                          const dataPoint: Record<string, any> = { subject: key };
                          compareData.radarData.forEach(item => {
                            if (item.name) {
                              dataPoint[item.name] = item[key as keyof typeof item];
                            }
                          });
                          return dataPoint;
                        }) : []}>
                          <PolarGrid stroke="#444" />
                          <PolarAngleAxis dataKey="subject" tick={{ fill: "#888", fontSize: 12 }} />
                          <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: "#888", fontSize: 10 }} />
                          {compareData.radarData.map((item, index) => item.name ? (
                            <Radar
                              key={item.name}
                              name={item.name}
                              dataKey={item.name}
                              stroke={["#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"][index]}
                              fill={["#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"][index]}
                              fillOpacity={0.3}
                            />
                          ) : null)}
                          <Legend wrapperStyle={{ color: "#fff" }} />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {/* 趋势折线图 */}
                  {compareData.trendData.length > 0 && (
                    <div className="card-glow rounded-lg p-6 backdrop-blur-sm border border-border/50">
                      <h3 className="text-lg font-bold text-white mb-4">评分趋势</h3>
                      {compareData.trendData.map((trend, index) => (
                        <div key={trend.symbol} className="mb-6 last:mb-0">
                          <h4 className="text-sm font-bold text-cyan-400 mb-2">{trend.symbol}</h4>
                          <ResponsiveContainer width="100%" height={200}>
                            <LineChart data={trend.data}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                              <XAxis dataKey="time" tick={{ fill: "#888", fontSize: 10 }} />
                              <YAxis domain={[0, 100]} tick={{ fill: "#888", fontSize: 10 }} />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: "#1a1a1a",
                                  border: "1px solid #333",
                                  borderRadius: "8px",
                                }}
                                labelStyle={{ color: "#fff" }}
                              />
                              <Line
                                type="monotone"
                                dataKey="score"
                                stroke={["#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"][index]}
                                strokeWidth={2}
                                dot={{ fill: ["#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"][index], r: 4 }}
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 对比表格 */}
                  <div className="card-glow rounded-lg p-6 backdrop-blur-sm border border-border/50 overflow-x-auto">
                    <h3 className="text-lg font-bold text-white mb-4">详细对比</h3>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border/30">
                          <th className="text-left py-2 text-muted-foreground">代币</th>
                          <th className="text-center py-2 text-muted-foreground">综合评分</th>
                          <th className="text-center py-2 text-muted-foreground">六爻</th>
                          <th className="text-center py-2 text-muted-foreground">梅花</th>
                          <th className="text-center py-2 text-muted-foreground">塔罗</th>
                          <th className="text-center py-2 text-muted-foreground">骰子</th>
                          <th className="text-center py-2 text-muted-foreground">评级</th>
                        </tr>
                      </thead>
                      <tbody>
                        {compareData.selected.map((record) => {
                          const report = JSON.parse(record.reportData) as DivinationReport;
                          return (
                            <tr key={record.id} className="border-b border-border/20">
                              <td className="py-3 text-white font-bold">{record.tokenSymbol}</td>
                              <td className="text-center text-cyan-400 font-bold">{record.totalScore}</td>
                              <td className="text-center text-white">{report.scores.individual_scores.liuyao.score}</td>
                              <td className="text-center text-white">{report.scores.individual_scores.meihua.score}</td>
                              <td className="text-center text-white">{report.scores.individual_scores.tarot.score}</td>
                              <td className="text-center text-white">{report.scores.individual_scores.dice.score}</td>
                              <td className={`text-center font-bold ${getLevelColor(record.level)}`}>
                                {record.level}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 历史记录列表 */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {data?.records.map((record, index) => {
                const isSelected = selectedIds.has(record.id);
                return (
                  <motion.div
                    key={record.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    className={`card-glow rounded-lg p-4 backdrop-blur-sm border ${getLevelBgColor(record.level)} hover:shadow-lg hover:shadow-cyan-500/20 transition-all cursor-pointer relative ${
                      isSelected ? "ring-2 ring-cyan-500" : ""
                    }`}
                    onClick={() => {
                      if (compareMode) {
                        toggleSelect(record.id);
                      } else {
                        handleViewReport(record.reportData);
                      }
                    }}
                  >
                    {/* 选中标记 */}
                    {compareMode && isSelected && (
                      <div className="absolute top-2 right-2 w-6 h-6 bg-cyan-500 rounded-full flex items-center justify-center">
                        <Check className="w-4 h-4 text-white" />
                      </div>
                    )}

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
                      {!compareMode && (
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
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </>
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
