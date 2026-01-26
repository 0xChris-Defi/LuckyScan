import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { Activity, History, Star, Settings, Loader2, TrendingUp, Heart, BarChart3 } from "lucide-react";
import { Link } from "wouter";

export default function Dashboard() {
  const { user } = useAuth();
  const { data: stats, isLoading: isLoadingStats } = trpc.dashboard.getUserStats.useQuery();
  const { data: trend, isLoading: isLoadingTrend } = trpc.dashboard.getAnalysisTrend.useQuery();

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
      icon: <Settings className="w-5 h-5" />,
      title: "设置",
      description: "个人信息和通知设置",
      href: "/dashboard/settings",
    },
  ];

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

        {/* 趋势图表 */}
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
              <div className="space-y-2">
                {trend.map((item) => (
                  <div key={item.date} className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      {new Date(item.date).toLocaleDateString()}
                    </span>
                    <div className="flex items-center gap-2">
                      <div
                        className="h-2 bg-primary rounded-full"
                        style={{ width: `${Math.min(item.count * 10, 200)}px` }}
                      />
                      <span className="text-sm font-medium w-8 text-right">
                        {item.count}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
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
      </div>
    </DashboardLayout>
  );
}
