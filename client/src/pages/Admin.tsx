import { useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation, Route, Switch } from "wouter";
import { AdminLayout } from "@/components/admin/AdminLayout";
import AlgorithmConfig from "@/components/admin/AlgorithmConfig";
import TelegramConfig from "@/components/admin/TelegramConfig";
import AdminLogs from "@/components/admin/AdminLogs";
import SiteConfig from "@/components/admin/SiteConfig";
import FooterConfig from "@/components/admin/FooterConfig";
import TGBotStats from "@/components/admin/TGBotStats";
import Statistics from "@/components/admin/Statistics";
import QueryLogs from "@/components/admin/QueryLogs";
import WebhookMonitor from "@/components/admin/WebhookMonitor";
import { WebhookLogs } from '@/components/admin/WebhookLogs';
import { WebhookPerformance } from '@/components/admin/WebhookPerformance';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * Admin后台管理页面
 * 仅admin角色可访问
 */
export default function Admin() {
  const { user, loading } = useAuth();
  const [location, setLocation] = useLocation();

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
    <AdminLayout>
      <Switch>
        {/* 默认路由：数据统计 */}
        <Route path="/admin">
          <Statistics />
        </Route>

        {/* 数据统计 */}
        <Route path="/admin/statistics">
          <Statistics />
        </Route>

        {/* 算法参数配置 */}
        <Route path="/admin/algorithm">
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
        </Route>

        {/* 网站配置 */}
        <Route path="/admin/site-config">
          <Card>
            <CardHeader>
              <CardTitle>网站配置</CardTitle>
              <CardDescription>
                管理网站标题、Logo、描述等基本信息
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SiteConfig />
            </CardContent>
          </Card>
        </Route>

        {/* 页脚配置 */}
        <Route path="/admin/footer-config">
          <Card>
            <CardHeader>
              <CardTitle>页脚配置</CardTitle>
              <CardDescription>
                管理网站页脚的版权信息、备案号和友情链接
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FooterConfig />
            </CardContent>
          </Card>
        </Route>

        {/* Telegram Bot配置 */}
        <Route path="/admin/telegram">
          <Card>
            <CardHeader>
              <CardTitle>Telegram Bot 配置</CardTitle>
              <CardDescription>
                配置Telegram Bot的Token和相关参数
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TelegramConfig />
            </CardContent>
          </Card>
        </Route>

        {/* TG Bot统计 */}
        <Route path="/admin/tg-stats">
          <TGBotStats />
        </Route>

        {/* Webhook监控 */}
        <Route path="/admin/webhook">
          <WebhookMonitor />
        </Route>

        {/* Webhook日志 */}
        <Route path="/admin/webhook-logs">
          <WebhookLogs />
        </Route>

        {/* Webhook性能监控 */}
        <Route path="/admin/webhook-performance">
          <WebhookPerformance />
        </Route>

        {/* 查询记录 */}
        <Route path="/admin/query-logs">
          <QueryLogs />
        </Route>

        {/* 操作日志 */}
        <Route path="/admin/logs">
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
        </Route>
      </Switch>
    </AdminLayout>
  );
}
