import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, TrendingUp, Users, Coins, BarChart3 } from "lucide-react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";

const COLORS = ["#10b981", "#3b82f6", "#8b5cf6", "#f59e0b"];

export default function Statistics() {
  const [trendDays, setTrendDays] = useState<7 | 30 | 90>(7);

  // 获取统计数据
  const { data: stats, isLoading: statsLoading } = trpc.site.getStatistics.useQuery();
  const { data: trends, isLoading: trendsLoading } = trpc.site.getQueryTrends.useQuery({ days: trendDays });
  const { data: hotTokens, isLoading: hotTokensLoading } = trpc.site.getHotTokens.useQuery({ limit: 10 });
  const { data: methodDist, isLoading: methodDistLoading } = trpc.site.getMethodDistribution.useQuery();
  const { data: scoreDist, isLoading: scoreDistLoading } = trpc.site.getScoreDistribution.useQuery();
  const { data: ratingDist, isLoading: ratingDistLoading } = trpc.site.getRatingDistribution.useQuery();

  // 占卜方法分布数据（从后端获取）
  const methodDistribution = methodDist?.map((item, index) => ({
    ...item,
    color: COLORS[index % COLORS.length],
  })) || [];

  // 评分分布数据（转换为直方图格式）
  const scoreDistribution = scoreDist?.map(item => ({
    range: item.range,
    count: item.count,
  })) || [];

  // 评级分布数据（转换为饼图格式）
  const ratingDistribution = ratingDist?.map((item, index) => ({
    name: item.rating,
    value: item.count,
    color: item.rating === "大吉" ? "#10b981" :
           item.rating === "吉" ? "#84cc16" :
           item.rating === "中平" ? "#f59e0b" :
           item.rating === "凶" ? "#f97316" :
           "#ef4444",
  })) || [];

  if (statsLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 关键指标卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">总查询次数</CardTitle>
            <BarChart3 className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalQueries?.toLocaleString() || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              累计查询记录
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">今日查询</CardTitle>
            <TrendingUp className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.todayQueries?.toLocaleString() || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              今天的查询次数
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">活跃用户</CardTitle>
            <Users className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.activeUsers?.toLocaleString() || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              最近7天活跃用户
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">代币总数</CardTitle>
            <Coins className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalTokens?.toLocaleString() || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              已查询的代币数量
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 查询趋势图表 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>查询趋势</CardTitle>
              <CardDescription>
                查看不同时间段的查询趋势
              </CardDescription>
            </div>
            <Tabs value={trendDays.toString()} onValueChange={(v) => setTrendDays(Number(v) as 7 | 30 | 90)}>
              <TabsList>
                <TabsTrigger value="7">7天</TabsTrigger>
                <TabsTrigger value="30">30天</TabsTrigger>
                <TabsTrigger value="90">90天</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </CardHeader>
        <CardContent>
          {trendsLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : trends && trends.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="date"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                />
                <YAxis
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={12}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="hsl(var(--accent))"
                  strokeWidth={2}
                  dot={{ fill: "hsl(var(--accent))" }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              暂无数据
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 热门代币排行 */}
        <Card>
          <CardHeader>
            <CardTitle>热门代币排行</CardTitle>
            <CardDescription>
              查询次数最多的代币 Top 10
            </CardDescription>
          </CardHeader>
          <CardContent>
            {hotTokensLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : hotTokens && hotTokens.length > 0 ? (
              <div className="space-y-3">
                {hotTokens.map((token, index) => (
                  <div key={token.contractAddress} className="flex items-center gap-3">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center text-sm font-bold text-accent">
                      {index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">
                        {token.tokenSymbol || token.contractAddress.slice(0, 8) + "..."}
                      </div>
                      <div className="text-xs text-muted-foreground truncate">
                        {token.contractAddress}
                      </div>
                    </div>
                    <div className="text-sm font-medium">
                      {token.queryCount} 次
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                暂无数据
              </div>
            )}
          </CardContent>
        </Card>

        {/* 占卜方法分布 */}
        <Card>
          <CardHeader>
            <CardTitle>占卜方法分布</CardTitle>
            <CardDescription>
              四大占卜方法的实际使用次数
            </CardDescription>
          </CardHeader>
          <CardContent>
            {methodDistLoading ? (
              <div className="flex justify-center items-center h-[300px]">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : methodDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={methodDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {methodDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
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
                暂无数据
              </div>
            )}
          </CardContent>
        </Card>

        {/* 评分分布直方图 */}
        <Card>
          <CardHeader>
            <CardTitle>评分分布</CardTitle>
            <CardDescription>
              代币评分的分布情况（0-100分）
            </CardDescription>
          </CardHeader>
          <CardContent>
            {scoreDistLoading ? (
              <div className="flex justify-center items-center h-[300px]">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : scoreDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={scoreDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="range"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                  <Bar dataKey="count" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                暂无数据
              </div>
            )}
          </CardContent>
        </Card>

        {/* 评级分布饼图 */}
        <Card>
          <CardHeader>
            <CardTitle>评级分布</CardTitle>
            <CardDescription>
              大凶/凶/中平/吉/大吉的分布情况
            </CardDescription>
          </CardHeader>
          <CardContent>
            {ratingDistLoading ? (
              <div className="flex justify-center items-center h-[300px]">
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
                    label={({ name, value }) => `${name}: ${value}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {ratingDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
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
                暂无数据
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
