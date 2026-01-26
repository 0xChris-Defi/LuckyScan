import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Menu, X, BarChart3, Settings, Bot, FileText, History, Globe, Layout, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/_core/hooks/useAuth";

interface AdminLayoutProps {
  children: React.ReactNode;
}

interface MenuItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  path: string;
}

const menuItems: MenuItem[] = [
  {
    id: "statistics",
    label: "数据统计",
    icon: <BarChart3 className="w-5 h-5" />,
    path: "/admin/statistics",
  },
  {
    id: "algorithm",
    label: "算法参数",
    icon: <Settings className="w-5 h-5" />,
    path: "/admin/algorithm",
  },
  {
    id: "site-config",
    label: "网站配置",
    icon: <Globe className="w-5 h-5" />,
    path: "/admin/site-config",
  },
  {
    id: "footer-config",
    label: "页脚配置",
    icon: <Layout className="w-5 h-5" />,
    path: "/admin/footer-config",
  },
  {
    id: "telegram",
    label: "Telegram Bot",
    icon: <Bot className="w-5 h-5" />,
    path: "/admin/telegram",
  },
  {
    id: "webhook",
    label: "Webhook监控",
    icon: <Bot className="w-5 h-5" />,
    path: "/admin/webhook",
  },
  {
    id: "tg-stats",
    label: "TG Bot统计",
    icon: <Users className="w-5 h-5" />,
    path: "/admin/tg-stats",
  },
  {
    id: "query-logs",
    label: "查询记录",
    icon: <FileText className="w-5 h-5" />,
    path: "/admin/query-logs",
  },
  {
    id: "logs",
    label: "操作日志",
    icon: <History className="w-5 h-5" />,
    path: "/admin/logs",
  },
];

export function AdminLayout({ children }: AdminLayoutProps) {
  const [location] = useLocation();
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path: string) => {
    if (path === "/admin" && location === "/admin") return true;
    if (path !== "/admin" && location.startsWith(path)) return true;
    return false;
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo区域 */}
      <div className="p-6 border-b border-border">
        <Link href="/admin">
          <a className="flex items-center gap-2 text-xl font-bold">
            <span className="text-2xl">⚙️</span>
            <span>Admin 管理后台</span>
          </a>
        </Link>
      </div>

      {/* 菜单列表 */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {menuItems.map((item) => (
          <Link key={item.id} href={item.path}>
            <a
              className={`
                flex items-center gap-3 px-4 py-3 rounded-lg transition-colors
                ${
                  isActive(item.path)
                    ? "bg-accent text-accent-foreground font-medium"
                    : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                }
              `}
              onClick={() => setMobileMenuOpen(false)}
            >
              {item.icon}
              <span>{item.label}</span>
            </a>
          </Link>
        ))}
      </nav>

      {/* 用户信息区域 */}
      <div className="p-4 border-t border-border">
        <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-muted">
          <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-accent-foreground font-bold">
            {user?.displayName?.[0] || user?.name?.[0] || "A"}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">
              {user?.displayName || user?.name || "管理员"}
            </div>
            <div className="text-xs text-muted-foreground">
              {user?.role === "admin" ? "超级管理员" : "管理员"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* 桌面端：固定侧边栏 */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:block lg:border-r lg:border-border lg:bg-card">
        <SidebarContent />
      </aside>

      {/* 移动端：顶部导航栏 */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 h-16 border-b border-border bg-card flex items-center justify-between px-4">
        <Link href="/admin">
          <a className="flex items-center gap-2 font-bold">
            <span className="text-xl">⚙️</span>
            <span>Admin</span>
          </a>
        </Link>

        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="w-6 h-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0">
            <SidebarContent />
          </SheetContent>
        </Sheet>
      </div>

      {/* 主内容区域 */}
      <main className="lg:pl-64 pt-16 lg:pt-0">
        <div className="container max-w-7xl py-6">
          {children}
        </div>
      </main>
    </div>
  );
}
