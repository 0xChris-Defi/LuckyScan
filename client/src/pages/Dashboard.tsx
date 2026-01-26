import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { Activity, History, Star, Settings, Loader2, TrendingUp, Heart, BarChart3, Target } from "lucide-react";
import { Link } from "wouter";
import {
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { useMemo } from "react";

export default function Dashboard() {
  const { user } = useAuth();
  const { data: stats, isLoading: isLoadingStats } = trpc.dashboard.getUserStats.useQuery();
  const { data: trend, isLoading: isLoadingTrend } = trpc.dashboard.getAnalysisTrend.useQuery();
  const { data: analyses, isLoading: isLoadingAnalyses } = trpc.dashboard.getUserAnalyses.useQuery({
    limit: 100,
    offset: 0,
  });

  const menuItems = [
    {
      icon: <Activity className="w-5 h-5" />,
      title: "我的分析",
      description: "查看所有历史分析记录",
      href: "/dashboard/analyses",
    },
    {
      icon: <History className="w-5 h-5" />,
      title: "历史记录",
      description: "浏览查询历史和趋势",
      href: "/dashboard/history",
    },
    {
      icon: <Star className="w-5 h-5" />,
      title: "收藏夹",
      description: "管理收藏的代币",
      href: "/dashboard/favorites",
    },
    {
      icon: <Target className="w-5 h-5" />,
      title: "雷达分析",
      description: "多维度代币对比分析",
      href: "/dashboard/radar",
    },
    {
      icon: <Settings className="w-5 h-5" />,
      title: "设置",
      description: "个人信息和通知设置",
      href: "/dashboard/settings",
    },
  ];

  // 计算各等级占比数据
  const ratingDistribution = useMemo(() => {
    if (!analyses) return [];

    const distribution: Record<string, number> = {
      "大吉": 0,
      "吉": 0,
      "中平": 0,
      "凶": 0,
      "大凶": 0,
    };

    analyses.forEach((analysis) => {
      const rating = analysis.rating || "未知";
      if (distribution[rating] !== undefined) {
        distribution[rating]++;
      }
    });

    return Object.entries(distribution)
      .filter(([, count]) => count > 0)
      .map(([name, value]) => ({ name, value }));
  }, [analyses]);

  // 计算热门代币排行数据（Top 10）
  const topTokens = useMemo(() => {
    if (!analyses) return [];

    return analyses
      .sort((a, b) => (b.queryCount || 0) - (a.queryCount || 0))
      .slice(0, 10)
      .map((analysis) => ({
        name: analysis.tokenSymbol || "Unknown",
        count: analysis.queryCount || 0,
        score: analysis.finalScore || 0,
      }));
  }, [analyses]);

  // 计算雷达图数据（各维度平均分）
  const radarData = useMemo(() => {
    if (!analyses || analyses.length === 0) return [];

    // 计算各维度的平均分
    const totals = {
      liuyao: 0,
      meihua: 0,
      tarot: 0,
      dice: 0,
      final: 0,
    };
    let count = 0;

    analyses.forEach((analysis) => {
      if (
        analysis.liuyaoScore !== null &&
        analysis.meihuaScore !== null &&
        analysis.tarotScore !== null &&
        analysis.diceScore !== null &&
        analysis.finalScore !== null
      ) {
        totals.liuyao += analysis.liuyaoScore;
        totals.meihua += analysis.meihuaScore;
        totals.tarot += analysis.tarotScore;
        totals.dice += analysis.diceScore;
        totals.final += analysis.finalScore;
        count++;
      }
    });

    if (count === 0) return [];

    return [
      {
        dimension: "六爻",
        value: Math.round(totals.liuyao / count),
        fullMark: 100,
      },
      {
        dimension: "梅花",
        value: Math.round(totals.meihua / count),
        fullMark: 100,
      },
      {
        dimension: "塔罗",
        value: Math.round(totals.tarot / count),
        fullMark: 100,
      },
      {
        dimension: "骰子",
        value: Math.round(totals.dice / count),
        fullMark: 100,
      },
      {
        dimension: "综合",
        value: Math.round(totals.final / count),
        fullMark: 100,
      },
    ];
  }, [analyses]);

  // 等级颜色映射
  const RATING_COLORS: Record<string, string> = {
    "大吉": "#10b981", // green-500
    "吉": "#34d399", // green-400
    "中平": "#eab308", // yellow-500
    "凶": "#f97316", // orange-500
    "大凶": "#ef4444", // red-500
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* 欢迎区域 */}
        <div>
          <h1 className="text-3xl font-bold mb-2">
            欢迎回来，{user?.name || "用户"}！
          </h1>
          <p className="text-muted-foreground">
            这是您的个人中心，管理您的分析记录和收藏
          </p>
        </div>

        {/* 统计卡片 */}
        {isLoadingStats ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  总分析次数
                </CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {stats?.totalAnalyses || 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  所有代币的查询总次数
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  收藏数量
                </CardTitle>
                <Heart className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {stats?.favoritesCount || 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  您收藏的代币数量
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  平均评分
                </CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {stats?.avgScore || "0.0"}
                </div>
                <p className="text-xs text-muted-foreground">
                  所有代币的平均分数
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* 快捷入口卡片 */}
        <div>
          <h2 className="text-xl font-semibold mb-4">快捷入口</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {menuItems.map((item) => (
              <Link key={item.href} href={item.href}>
                <Card className="p-6 hover:shadow-lg transition-shadow cursor-pointer">
                  <div className="flex items-start justify-between mb-4">
                    <div className="p-2 bg-accent/10 rounded-lg text-accent">
                      {item.icon}
                    </div>
                  </div>
                  <h3 className="font-semibold mb-1">{item.title}</h3>
                  <p className="text-sm text-muted-foreground">
                    {item.description}
                  </p>
                </Card>
              </Link>
            ))}
          </div>
        </div>

        {/* 图表区域 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 趋势折线图 */}
          <Card>
            <CardHeader>
              <CardTitle>最近7天分析趋势</CardTitle>
              <CardDescription>
                每日新增分析记录数量
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingTrend ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                </div>
              ) : trend && trend.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(value) => new Date(value).toLocaleDateString("zh-CN", { month: "numeric", day: "numeric" })}
                      stroke="hsl(var(--muted-foreground))"
                    />
                    <YAxis stroke="hsl(var(--muted-foreground))" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                      labelFormatter={(value) => new Date(value).toLocaleDateString()}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="count"
                      name="分析次数"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                      dot={{ fill: "hsl(var(--primary))" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Activity className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>暂无趋势数据</p>
                  <p className="text-sm mt-2">
                    开始分析代币后，这里将显示您的活动趋势
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 等级占比饼图 */}
          <Card>
            <CardHeader>
              <CardTitle>评级分布</CardTitle>
              <CardDescription>
                各等级代币占比
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingAnalyses ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                </div>
              ) : ratingDistribution.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={ratingDistribution}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {ratingDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={RATING_COLORS[entry.name] || "#888"} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>暂无评级数据</p>
                  <p className="text-sm mt-2">
                    开始分析代币后，这里将显示评级分布
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 雷达图 - 多维度分析 */}
          <Card>
            <CardHeader>
              <CardTitle>多维度雷达分析</CardTitle>
              <CardDescription>
                各占卜方法的平均评分表现
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingAnalyses ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                </div>
              ) : radarData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="hsl(var(--border))" />
                    <PolarAngleAxis
                      dataKey="dimension"
                      tick={{ fill: "hsl(var(--foreground))", fontSize: 12 }}
                    />
                    <PolarRadiusAxis
                      angle={90}
                      domain={[0, 100]}
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
                    />
                    <Radar
                      name="平均评分"
                      dataKey="value"
                      stroke="hsl(var(--primary))"
                      fill="hsl(var(--primary))"
                      fillOpacity={0.6}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Legend />
                  </RadarChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Target className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>暂无雷达分析数据</p>
                  <p className="text-sm mt-2">
                    开始分析代币后，这里将显示多维度评分
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 热门代币排行柱状图 */}
          <Card>
            <CardHeader>
              <CardTitle>热门代币排行</CardTitle>
              <CardDescription>
                查询次数最多的前10个代币
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingAnalyses ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                </div>
              ) : topTokens.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={topTokens}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" />
                    <YAxis stroke="hsl(var(--muted-foreground))" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Legend />
                    <Bar dataKey="count" name="查询次数" fill="hsl(var(--primary))" />
                    <Bar dataKey="score" name="评分" fill="hsl(var(--accent))" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <TrendingUp className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>暂无热门代币数据</p>
                  <p className="text-sm mt-2">
                    开始分析代币后，这里将显示热门代币排行
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
