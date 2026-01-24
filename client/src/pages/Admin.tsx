import { useState, useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Settings, Bot, Activity } from "lucide-react";
import AlgorithmConfig from "@/components/admin/AlgorithmConfig";
import TelegramConfig from "@/components/admin/TelegramConfig";
import AdminLogs from "@/components/admin/AdminLogs";

/**
 * Admin后台管理页面
 * 仅admin角色可访问
 */
export default function Admin() {
  const { user, loading } = useAuth();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("algorithm");

  // 权限检查和重定向
  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin')) {
      setLocation('/');
    }
  }, [user, loading, setLocation]);

  // 加载中
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // 未登录或非admin用户，显示加载状态（等待重定向）
  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Redirecting...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* 顶部导航栏 */}
      <nav className="border-b border-border/50 backdrop-blur-sm sticky top-0 z-10 bg-background/80">
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="w-6 h-6 text-accent" />
            <h1 className="text-2xl font-bold">Admin 管理后台</h1>
          </div>
          <div className="text-sm text-muted-foreground">
            {user.name || user.email}
          </div>
        </div>
      </nav>

      {/* 主内容区 */}
      <div className="container py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="algorithm" className="gap-2">
              <Settings className="w-4 h-4" />
              算法参数
            </TabsTrigger>
            <TabsTrigger value="telegram" className="gap-2">
              <Bot className="w-4 h-4" />
              Telegram Bot
            </TabsTrigger>
            <TabsTrigger value="logs" className="gap-2">
              <Activity className="w-4 h-4" />
              操作日志
            </TabsTrigger>
          </TabsList>

          {/* 算法参数配置 */}
          <TabsContent value="algorithm">
            <Card>
              <CardHeader>
                <CardTitle>算法参数配置</CardTitle>
                <CardDescription>
                  调整四大占卜方法的评分权重和算法参数
                </CardDescription>
              </CardHeader>
              <CardContent>
                <AlgorithmConfig />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Telegram Bot配置 */}
          <TabsContent value="telegram">
            <Card>
              <CardHeader>
                <CardTitle>Telegram Bot 配置</CardTitle>
                <CardDescription>
                  管理Telegram Bot的webhook、欢迎消息和命令响应
                </CardDescription>
              </CardHeader>
              <CardContent>
                <TelegramConfig />
              </CardContent>
            </Card>
          </TabsContent>

          {/* 操作日志 */}
          <TabsContent value="logs">
            <Card>
              <CardHeader>
                <CardTitle>操作日志</CardTitle>
                <CardDescription>
                  查看所有管理员操作记录
                </CardDescription>
              </CardHeader>
              <CardContent>
                <AdminLogs />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
