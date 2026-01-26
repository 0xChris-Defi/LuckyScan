import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Activity, History, Star, Settings } from "lucide-react";
import { Link } from "wouter";

export default function Dashboard() {
  const { user } = useAuth();

  const menuItems = [
    {
      icon: <Activity className="w-5 h-5" />,
      title: "我的分析",
      description: "查看所有历史分析记录",
      href: "/dashboard/analyses",
      count: 0, // TODO: 从API获取实际数量
    },
    {
      icon: <History className="w-5 h-5" />,
      title: "历史记录",
      description: "浏览查询历史和趋势",
      href: "/dashboard/history",
      count: 0,
    },
    {
      icon: <Star className="w-5 h-5" />,
      title: "收藏夹",
      description: "管理收藏的代币",
      href: "/dashboard/favorites",
      count: 0,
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

        {/* 快捷入口卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {menuItems.map((item) => (
            <Link key={item.href} href={item.href}>
              <Card className="p-6 hover:shadow-lg transition-shadow cursor-pointer">
                <div className="flex items-start justify-between mb-4">
                  <div className="p-2 bg-accent/10 rounded-lg text-accent">
                    {item.icon}
                  </div>
                  {item.count !== undefined && (
                    <span className="text-2xl font-bold">{item.count}</span>
                  )}
                </div>
                <h3 className="font-semibold mb-1">{item.title}</h3>
                <p className="text-sm text-muted-foreground">
                  {item.description}
                </p>
              </Card>
            </Link>
          ))}
        </div>

        {/* 最近活动 */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">最近活动</h2>
          <div className="text-center py-12 text-muted-foreground">
            <Activity className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>暂无最近活动</p>
            <p className="text-sm mt-2">
              开始分析代币后，这里将显示您的活动记录
            </p>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
