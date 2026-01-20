import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ArrowLeft, User, Bell, Shield, Link as LinkIcon } from "lucide-react";

export default function Settings() {
  const { user, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  
  // Dialog状态
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  
  // 个人信息状态
  const [nickname, setNickname] = useState(user?.name || "");
  
  // 通知设置状态
  const [notifyDivination, setNotifyDivination] = useState(true);
  const [notifyHotTokens, setNotifyHotTokens] = useState(true);
  const [notifySystem, setNotifySystem] = useState(true);
  
  // 隐私设置状态
  const [publicHistory, setPublicHistory] = useState(false);
  const [allowAnalytics, setAllowAnalytics] = useState(true);

  const handleSave = () => {
    console.log("保存设置:", {
      nickname,
      notifyDivination,
      notifyHotTokens,
      notifySystem,
      publicHistory,
      allowAnalytics,
    });
    // TODO: 实现后端API保存设置
    setShowSuccessDialog(true);
  };
  
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">请先登录</p>
          <Button onClick={() => setLocation("/")}>返回首页</Button>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-background">
      {/* 顶部导航 */}
      <div className="border-b border-border/50 backdrop-blur-sm sticky top-0 z-10 bg-background/80">
        <div className="container py-4 flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation("/")}
            className="gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            返回首页
          </Button>
          <h1 className="text-xl font-bold text-accent">账号设置</h1>
        </div>
      </div>

      {/* 主内容区 */}
      <div className="container py-8 max-w-3xl">
        {/* 个人信息 */}
        <div className="mb-8 p-6 rounded-lg border border-border/50 bg-card">
          <div className="flex items-center gap-2 mb-6">
            <User className="w-5 h-5 text-accent" />
            <h2 className="text-lg font-bold">个人信息</h2>
          </div>

          {/* 头像 */}
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-full bg-accent/20 flex items-center justify-center text-2xl font-bold text-accent">
              {user?.name?.[0] || "7"}
            </div>
            <div>
              <p className="font-medium">更换头像 (即将推出)</p>
            </div>
          </div>

          {/* 昵称 */}
          <div className="mb-4">
            <label className="text-sm text-muted-foreground mb-2 block">
              昵称
            </label>
            <Input
              type="text"
              placeholder="输入昵称"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="max-w-md"
            />
          </div>

          {/* 邮箱 */}
          <div>
            <label className="text-sm text-muted-foreground mb-2 block">
              邮箱
            </label>
            <p className="text-foreground">{user?.email || "chrisbitcoin9999@gmail.com"}</p>
          </div>
        </div>

        {/* 账号绑定 */}
        <div className="mb-8 p-6 rounded-lg border border-border/50 bg-card">
          <div className="flex items-center gap-2 mb-6">
            <LinkIcon className="w-5 h-5 text-accent" />
            <h2 className="text-lg font-bold">账号绑定</h2>
          </div>

          {/* Google */}
          <div className="flex items-center justify-between py-4 border-b border-border/30">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center">
                <span className="text-xl">G</span>
              </div>
              <div>
                <p className="font-medium">Google</p>
                <p className="text-sm text-muted-foreground">
                  {user?.email || "chrisbitcoin9999@gmail.com"}
                </p>
              </div>
            </div>
            <span className="text-sm text-muted-foreground">已绑定</span>
          </div>

          {/* Twitter */}
          <div className="flex items-center justify-between py-4 border-b border-border/30">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center">
                <span className="text-xl text-white">𝕏</span>
              </div>
              <div>
                <p className="font-medium">X (Twitter)</p>
                <p className="text-sm text-muted-foreground">未绑定</p>
              </div>
            </div>
            <Button variant="outline" size="sm">
              绑定
            </Button>
          </div>

          {/* 加密钱包 */}
          <div className="flex items-center justify-between py-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                <span className="text-xl text-white">₿</span>
              </div>
              <div>
                <p className="font-medium">加密钱包</p>
                <p className="text-sm text-muted-foreground">未绑定</p>
              </div>
            </div>
            <Button variant="outline" size="sm">
              绑定
            </Button>
          </div>
        </div>

        {/* 通知设置 */}
        <div className="mb-8 p-6 rounded-lg border border-border/50 bg-card">
          <div className="flex items-center gap-2 mb-6">
            <Bell className="w-5 h-5 text-accent" />
            <h2 className="text-lg font-bold">通知设置</h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between py-3">
              <div>
                <p className="font-medium">占卜结果通知</p>
                <p className="text-sm text-muted-foreground">
                  分析完成后发送通知
                </p>
              </div>
              <Switch
                checked={notifyDivination}
                onCheckedChange={setNotifyDivination}
              />
            </div>

            <div className="flex items-center justify-between py-3">
              <div>
                <p className="font-medium">热门代币提醒</p>
                <p className="text-sm text-muted-foreground">
                  新增热门代币时提醒
                </p>
              </div>
              <Switch
                checked={notifyHotTokens}
                onCheckedChange={setNotifyHotTokens}
              />
            </div>

            <div className="flex items-center justify-between py-3">
              <div>
                <p className="font-medium">系统消息通知</p>
                <p className="text-sm text-muted-foreground">
                  接收系统更新和公告
                </p>
              </div>
              <Switch
                checked={notifySystem}
                onCheckedChange={setNotifySystem}
              />
            </div>
          </div>
        </div>

        {/* 隐私设置 */}
        <div className="mb-8 p-6 rounded-lg border border-border/50 bg-card">
          <div className="flex items-center gap-2 mb-6">
            <Shield className="w-5 h-5 text-accent" />
            <h2 className="text-lg font-bold">隐私设置</h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between py-3">
              <div>
                <p className="font-medium">公开历史记录</p>
                <p className="text-sm text-muted-foreground">
                  允许其他用户查看你的占卜历史
                </p>
              </div>
              <Switch
                checked={publicHistory}
                onCheckedChange={setPublicHistory}
              />
            </div>

            <div className="flex items-center justify-between py-3">
              <div>
                <p className="font-medium">允许数据分析</p>
                <p className="text-sm text-muted-foreground">
                  同意我们收集产品使用数据
                </p>
              </div>
              <Switch
                checked={allowAnalytics}
                onCheckedChange={setAllowAnalytics}
              />
            </div>
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="flex gap-4 justify-end">
          <Button
            variant="outline"
            onClick={() => setLocation("/")}
          >
            取消
          </Button>
          <Button
            onClick={handleSave}
            className="bg-accent hover:bg-accent/90 text-accent-foreground"
          >
            保存设置
          </Button>
        </div>
      </div>

      {/* 保存成功对话框 */}
      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>✅ 保存成功</DialogTitle>
            <DialogDescription>
              您的设置已成功保存
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => setShowSuccessDialog(false)}>
              确定
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
