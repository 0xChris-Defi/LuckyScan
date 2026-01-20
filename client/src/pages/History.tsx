import React, { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { motion, AnimatePresence } from "framer-motion";
import { Clock, Trash2, ChevronLeft, BarChart3, List, Check, Search, Filter, ArrowUpDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import ReportDialogV2 from "@/components/ReportDialogV2";
import TokenHistoryDialog from "@/components/TokenHistoryDialog";
import { useAuth } from "@/_core/hooks/useAuth";

import { useLocation } from "wouter";
import type { DivinationReport } from "@shared/divination-types";
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  ResponsiveContainer,
} from "recharts";

export default function History() {
  const { user, isAuthenticated } = useAuth();
  const [location, setLocation] = useLocation();
  const [selectedReport, setSelectedReport] = useState<DivinationReport | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [tokenHistoryDialogOpen, setTokenHistoryDialogOpen] = useState(false);
  const [selectedToken, setSelectedToken] = useState<{ contractAddress: string; tokenSymbol: string } | null>(null);
  const [compareMode, setCompareMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  
  // 批量操作状态
  const [batchMode, setBatchMode] = useState(false);
  const [batchSelectedIds, setBatchSelectedIds] = useState<Set<number>>(new Set());
  
  // 搜索和筛选状态
  const [searchQuery, setSearchQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"time-desc" | "time-asc" | "score-desc" | "score-asc">("time-desc");
  
  // 标签页状态：history 或 favorites
  // 根据URL自动切换标签页
  const [activeTab, setActiveTab] = useState<"history" | "favorites">(
    location === "/favorites" ? "favorites" : "history"
  );
  
  // 监听URL变化，自动切换标签页
  React.useEffect(() => {
    if (location === "/favorites") {
      setActiveTab("favorites");
    } else if (location === "/history") {
      setActiveTab("history");
    }
  }, [location]);

  // 获取历史记录列表
  const { data, isLoading, refetch } = trpc.history.getHistory.useQuery(
    { limit: 50, offset: 0 },
    { enabled: isAuthenticated && activeTab === "history" }
  );
  
  // 获取收藏列表
  const { data: favoritesData, isLoading: favoritesLoading, refetch: refetchFavorites } = trpc.favorites.list.useQuery(
    undefined,
    { enabled: isAuthenticated && activeTab === "favorites" }
  );
  
  // 取消收藏的mutation
  const removeFavoriteMutation = trpc.favorites.remove.useMutation({
    onSuccess: () => {
      refetchFavorites();
    },
  });

  // 删除历史记录 mutation
  const deleteMutation = trpc.history.deleteHistory.useMutation({
    onSuccess: () => {
      refetch();
    },
  });

  // 批量删除 mutation
  const batchDeleteMutation = trpc.history.batchDeleteHistory.useMutation({
    onSuccess: () => {
      refetch();
      setBatchSelectedIds(new Set());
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

  const handleBatchDelete = () => {
    if (batchSelectedIds.size === 0) {
      alert("请先选择要删除的记录");
      return;
    }
    
    if (confirm(`确定要删除选中的 ${batchSelectedIds.size} 条记录吗？此操作不可恢复！`)) {
      batchDeleteMutation.mutate({ ids: Array.from(batchSelectedIds) });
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

  const toggleBatchSelect = (id: number) => {
    const newSelected = new Set(batchSelectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setBatchSelectedIds(newSelected);
  };

  const selectAll = () => {
    const allIds = new Set(filteredRecords.map(r => r.id));
    setBatchSelectedIds(allIds);
  };

  const deselectAll = () => {
    setBatchSelectedIds(new Set());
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

  // 筛选和排序后的记录
  const filteredRecords = useMemo(() => {
    if (!data?.records) return [];
    
    let filtered = data.records;
    
    // 搜索过滤
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.tokenSymbol?.toLowerCase().includes(query) ||
          r.tokenName?.toLowerCase().includes(query) ||
          r.contractAddress?.toLowerCase().includes(query)
      );
    }
    
    // 评级筛选
    if (levelFilter !== "all") {
      filtered = filtered.filter((r) => r.level === levelFilter);
    }
    
    // 排序
    const sorted = [...filtered];
    if (sortBy === "time-desc") {
      sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else if (sortBy === "time-asc") {
      sorted.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } else if (sortBy === "score-desc") {
      sorted.sort((a, b) => b.totalScore - a.totalScore);
    } else if (sortBy === "score-asc") {
      sorted.sort((a, b) => a.totalScore - b.totalScore);
    }
    
    return sorted;
  }, [data, searchQuery, levelFilter, sortBy]);
  
  // 准备对比数据
  const compareData = useMemo(() => {
    if (!filteredRecords || selectedIds.size === 0) return null;

    const selected = filteredRecords.filter((r) => selectedIds.has(r.id));
    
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

    // 按代币分组的趋势数据（使用全部数据，不受筛选影响）
    const trendByToken = new Map<string, Array<{ time: string; score: number }>>();
    if (data?.records) {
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
    }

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
            onClick={() => window.location.href = '/'}
            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
          >
            返回首页连接钱包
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
            <div className="flex items-center gap-4">
              <button
                onClick={() => setActiveTab("history")}
                className={`text-xl font-bold transition-colors ${
                  activeTab === "history"
                    ? "text-cyan-400 glow-text"
                    : "text-muted-foreground hover:text-white"
                }`}
              >
                📜 历史记录
              </button>
              <button
                onClick={() => setActiveTab("favorites")}
                className={`text-xl font-bold transition-colors ${
                  activeTab === "favorites"
                    ? "text-yellow-400 glow-text"
                    : "text-muted-foreground hover:text-white"
                }`}
              >
                ⭐ 我的收藏
              </button>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {!compareMode && !batchMode && (
              <div className="text-sm text-muted-foreground">
                共 {filteredRecords.length} 条记录
              </div>
            )}
            {!compareMode && (
              <Button
                variant={batchMode ? "default" : "ghost"}
                size="sm"
                onClick={() => {
                  setBatchMode(!batchMode);
                  if (batchMode) {
                    setBatchSelectedIds(new Set());
                  }
                }}
                className={batchMode ? "bg-purple-500 hover:bg-purple-600" : ""}
              >
                {batchMode ? <List className="w-4 h-4 mr-2" /> : <Check className="w-4 h-4 mr-2" />}
                {batchMode ? "取消" : "批量管理"}
              </Button>
            )}
            {!batchMode && (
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
            )}
            <div className="text-sm text-muted-foreground">
              {user?.name || "用户"}
            </div>
          </div>
        </div>
      </motion.nav>

      {/* 主内容 */}
      <div className="container py-8">
        {/* 搜索和筛选工具栏 */}
        {!compareMode && data?.records && data.records.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 space-y-4"
          >
            {/* 搜索框 */}
            <div className="flex flex-col md:flex-row gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="搜索代币名称、符号或合约地址..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-10 py-2 bg-muted/30 border border-border/50 rounded-lg text-white placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              
              {/* 评级筛选 */}
              <div className="relative">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <select
                  value={levelFilter}
                  onChange={(e) => setLevelFilter(e.target.value)}
                  className="pl-10 pr-8 py-2 bg-muted/30 border border-border/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50 appearance-none cursor-pointer min-w-[140px]"
                >
                  <option value="all">全部评级</option>
                  <option value="大吉">大吉</option>
                  <option value="吉">吉</option>
                  <option value="中平">中平</option>
                  <option value="凶">凶</option>
                  <option value="大凶">大凶</option>
                </select>
              </div>
              
              {/* 排序选择 */}
              <div className="relative">
                <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="pl-10 pr-8 py-2 bg-muted/30 border border-border/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50 appearance-none cursor-pointer min-w-[160px]"
                >
                  <option value="time-desc">时间：最新优先</option>
                  <option value="time-asc">时间：最早优先</option>
                  <option value="score-desc">评分：高到低</option>
                  <option value="score-asc">评分：低到高</option>
                </select>
              </div>
              
              {/* 清空筛选按钮 */}
              {(searchQuery || levelFilter !== "all" || sortBy !== "time-desc") && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("");
                    setLevelFilter("all");
                    setSortBy("time-desc");
                  }}
                  className="text-cyan-400 hover:text-cyan-300"
                >
                  <X className="w-4 h-4 mr-1" />
                  清空
                </Button>
              )}
            </div>
            
            {/* 筛选结果提示 */}
            {(searchQuery || levelFilter !== "all") && (
              <div className="text-sm text-muted-foreground">
                {searchQuery && (
                  <span>搜索 "{searchQuery}" </span>
                )}
                {levelFilter !== "all" && (
                  <span>筛选评级 "{levelFilter}" </span>
                )}
                <span className="text-cyan-400">找到 {filteredRecords.length} 条记录</span>
              </div>
            )}
          </motion.div>
        )}

        {isLoading ? (
          <div className="text-center py-20">
            <div className="inline-block w-8 h-8 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-muted-foreground mt-4">加载中...</p>
          </div>
        ) : !data?.records || data.records.length === 0 ? (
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

            {/* 批量管理模式提示和操作栏 */}
            <AnimatePresence>
              {batchMode && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="mb-6 p-4 bg-purple-500/10 border border-purple-500/30 rounded-lg"
                >
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <div className="flex items-center gap-4">
                      <p className="text-sm text-purple-400">
                        📝 已选择 {batchSelectedIds.size} 条记录
                      </p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={selectAll}
                        className="text-purple-400 hover:text-purple-300 hover:bg-purple-500/20"
                      >
                        全选
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={deselectAll}
                        className="text-purple-400 hover:text-purple-300 hover:bg-purple-500/20"
                      >
                        取消全选
                      </Button>
                    </div>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={handleBatchDelete}
                      disabled={batchSelectedIds.size === 0 || batchDeleteMutation.isPending}
                      className="bg-red-500 hover:bg-red-600"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      {batchDeleteMutation.isPending ? "删除中..." : `删除选中的 ${batchSelectedIds.size} 条`}
                    </Button>
                  </div>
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

            {/* 收藏列表 */}
            {activeTab === "favorites" && (
              favoritesLoading ? (
                <div className="text-center py-20">
                  <Clock className="w-16 h-16 text-muted-foreground mx-auto mb-4 animate-spin" />
                  <p className="text-muted-foreground mt-4">加载中...</p>
                </div>
              ) : !favoritesData || favoritesData.length === 0 ? (
                <div className="text-center py-20">
                  <div className="text-6xl mb-4">⭐</div>
                  <h3 className="text-xl font-bold text-white mb-2">暂无收藏</h3>
                  <p className="text-muted-foreground mb-6">
                    在分析报告中点击星星按钮即可收藏代币
                  </p>
                  <Button
                    onClick={() => setLocation("/")}
                    className="bg-cyan-500 hover:bg-cyan-600"
                  >
                    开始分析
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {favoritesData.map((favorite, index) => {
                    
                    return (
                      <motion.div
                        key={favorite.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        className="card-glow rounded-lg p-4 backdrop-blur-sm border border-yellow-500/30 hover:shadow-lg hover:shadow-yellow-500/20 transition-all cursor-pointer relative"
                        onClick={async () => {
                          // 点击收藏代币时，重新查询并打开报告
                          setLocation(`/?ca=${favorite.contractAddress}`);
                        }}
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-lg font-bold text-white">
                                {favorite.tokenSymbol || "Unknown"}
                              </h3>
                              <span className="text-yellow-400">⭐</span>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {favorite.tokenName || "Unknown Token"}
                            </p>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (confirm("确定要取消收藏吗？")) {
                                removeFavoriteMutation.mutate({
                                  contractAddress: favorite.contractAddress,
                                });
                              }
                            }}
                            className="p-2 hover:bg-red-500/20 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4 text-red-400" />
                          </button>
                        </div>
                        
                        {favorite.divinationData && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-sm text-muted-foreground">综合评分</span>
                              <span className="text-lg font-bold text-cyan-400">
                                {favorite.divinationData.finalScore}
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-sm text-muted-foreground">评级</span>
                              <span className={`font-bold ${getLevelColor(favorite.divinationData.rating || "")}`}>
                                {favorite.divinationData.rating}
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-sm text-muted-foreground">查询次数</span>
                              <span className="text-sm text-white">
                                {favorite.divinationData.queryCount} 次
                              </span>
                            </div>
                          </div>
                        )}
                        
                        <div className="mt-3 pt-3 border-t border-border/30">
                          <p className="text-xs text-muted-foreground">
                            收藏于 {new Date(favorite.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )
            )}
            
            {/* 历史记录列表 */}
            {activeTab === "history" && filteredRecords.length === 0 ? (
              <div className="text-center py-20">
                <Search className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-xl font-bold text-white mb-2">未找到匹配的记录</h3>
                <p className="text-muted-foreground mb-6">
                  尝试调整搜索条件或筛选条件
                </p>
                <Button
                  onClick={() => {
                    setSearchQuery("");
                    setLevelFilter("all");
                    setSortBy("time-desc");
                  }}
                  variant="ghost"
                  className="text-cyan-400 hover:text-cyan-300"
                >
                  清空筛选
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredRecords.map((record, index) => {
                const isCompareSelected = selectedIds.has(record.id);
                const isBatchSelected = batchSelectedIds.has(record.id);
                return (
                  <motion.div
                    key={record.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    className={`card-glow rounded-lg p-4 backdrop-blur-sm border ${getLevelBgColor(record.level)} hover:shadow-lg hover:shadow-cyan-500/20 transition-all cursor-pointer relative ${
                      isCompareSelected ? "ring-2 ring-cyan-500" : ""
                    } ${
                      isBatchSelected ? "ring-2 ring-purple-500" : ""
                    }`}
                    onClick={() => {
                      if (compareMode) {
                        toggleSelect(record.id);
                      } else if (batchMode) {
                        toggleBatchSelect(record.id);
                      } else {
                        handleViewReport(record.reportData);
                      }
                    }}
                  >
                    {/* 对比模式选中标记 */}
                    {compareMode && isCompareSelected && (
                      <div className="absolute top-2 right-2 w-6 h-6 bg-cyan-500 rounded-full flex items-center justify-center">
                        <Check className="w-4 h-4 text-white" />
                      </div>
                    )}
                    
                    {/* 批量选择复选框 */}
                    {batchMode && (
                      <div className="absolute top-2 left-2">
                        <input
                          type="checkbox"
                          checked={isBatchSelected}
                          onChange={(e) => {
                            e.stopPropagation();
                            toggleBatchSelect(record.id);
                          }}
                          className="w-5 h-5 rounded border-2 border-purple-500 bg-transparent checked:bg-purple-500 cursor-pointer"
                        />
                      </div>
                    )}

                    {/* 代币信息 */}
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-bold text-white">
                            {record.tokenSymbol}
                          </h3>
                          {/* 查询次数标签 */}
                          {record.queryCount && record.queryCount > 1 && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedToken({
                                  contractAddress: record.contractAddress || "",
                                  tokenSymbol: record.tokenSymbol || "",
                                });
                                setTokenHistoryDialogOpen(true);
                              }}
                              className="px-2 py-0.5 text-xs rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 hover:bg-cyan-500/30 transition-colors"
                            >
                              查询{record.queryCount}次
                            </button>
                          )}
                        </div>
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
                      {!compareMode && !batchMode && (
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
            )}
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

      {/* 代币历史记录弹窗 */}
      {selectedToken && (
        <TokenHistoryDialog
          open={tokenHistoryDialogOpen}
          onOpenChange={setTokenHistoryDialogOpen}
          contractAddress={selectedToken.contractAddress}
          tokenSymbol={selectedToken.tokenSymbol}
        />
      )}
    </div>
  );
}
