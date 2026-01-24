import { useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation, Route, Switch } from "wouter";
import { AdminLayout } from "@/components/admin/AdminLayout";
import AlgorithmConfig from "@/components/admin/AlgorithmConfig";
import TelegramConfig from "@/components/admin/TelegramConfig";
import AdminLogs from "@/components/admin/AdminLogs";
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
        {/* 默认路由：数据统计（暂时显示占位符） */}
        <Route path="/admin">
          <Card>
            <CardHeader>
              <CardTitle>数据统计</CardTitle>
              <CardDescription>
                查看网站的关键数据指标和趋势
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-muted-foreground">
                数据统计功能开发中...
              </div>
            </CardContent>
          </Card>
        </Route>

        {/* 数据统计 */}
        <Route path="/admin/statistics">
          <Card>
            <CardHeader>
              <CardTitle>数据统计</CardTitle>
              <CardDescription>
                查看网站的关键数据指标和趋势
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-muted-foreground">
                数据统计功能开发中...
              </div>
            </CardContent>
          </Card>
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
              <div className="text-center py-12 text-muted-foreground">
                网站配置功能开发中...
              </div>
            </CardContent>
          </Card>
        </Route>

        {/* Telegram Bot配置 */}
        <Route path="/admin/telegram">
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
        </Route>

        {/* 查询记录 */}
        <Route path="/admin/query-logs">
          <Card>
            <CardHeader>
              <CardTitle>查询记录</CardTitle>
              <CardDescription>
                查看所有用户的代币查询历史
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-muted-foreground">
                查询记录功能开发中...
              </div>
            </CardContent>
          </Card>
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
