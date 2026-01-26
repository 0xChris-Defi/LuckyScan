import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { User, Bell, Shield } from "lucide-react";

export default function DashboardSettings() {
  const { user } = useAuth();

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">设置</h1>
          <p className="text-muted-foreground">
            管理您的个人信息和偏好设置
          </p>
        </div>

        {/* 个人信息 */}
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <User className="w-5 h-5" />
            <h2 className="text-xl font-semibold">个人信息</h2>
          </div>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-muted-foreground">用户名</label>
              <p className="font-medium">{user?.name || "未设置"}</p>
            </div>
            <div>
              <label className="text-sm text-muted-foreground">用户ID</label>
              <p className="font-mono text-sm">{user?.openId || "未登录"}</p>
            </div>
          </div>
        </Card>

        {/* 通知设置 */}
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <Bell className="w-5 h-5" />
            <h2 className="text-xl font-semibold">通知设置</h2>
          </div>
          <div className="text-muted-foreground">
            <p>通知功能即将上线...</p>
          </div>
        </Card>

        {/* 隐私与安全 */}
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <Shield className="w-5 h-5" />
            <h2 className="text-xl font-semibold">隐私与安全</h2>
          </div>
          <div className="text-muted-foreground">
            <p>隐私设置即将上线...</p>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
