import { useState, useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2, Check, X, Wallet } from "lucide-react";

export default function Settings() {
  const { user, loading: authLoading } = useAuth();
  const utils = trpc.useUtils();

  // 获取用户设置
  const { data: settings, isLoading: settingsLoading } = trpc.settings.getSettings.useQuery(undefined, {
    enabled: !!user,
  });

  // 获取已绑定的钱包
  const { data: wallets, isLoading: walletsLoading } = trpc.walletBinding.getWallets.useQuery(undefined, {
    enabled: !!user,
  });

  // 本地状态
  const [nickname, setNickname] = useState("");
  const [notifyDivination, setNotifyDivination] = useState(true);
  const [notifyHotTokens, setNotifyHotTokens] = useState(true);
  const [notifySystem, setNotifySystem] = useState(true);
  const [publicHistory, setPublicHistory] = useState(false);
  const [allowAnalytics, setAllowAnalytics] = useState(true);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);

  // 当设置加载完成后，更新本地状态
  useEffect(() => {
    if (settings) {
      setNickname(settings.nickname || "");
      setNotifyDivination(settings.notifyDivination);
      setNotifyHotTokens(settings.notifyHotTokens);
      setNotifySystem(settings.notifySystem);
      setPublicHistory(settings.publicHistory);
      setAllowAnalytics(settings.allowAnalytics);
    }
  }, [settings]);

  // 更新设置mutation
  const updateSettingsMutation = trpc.settings.updateSettings.useMutation({
    onSuccess: () => {
      utils.settings.getSettings.invalidate();
      setShowSuccessDialog(true);
    },
  });

  // 解绑钱包mutation
  const unbindWalletMutation = trpc.walletBinding.unbindWallet.useMutation({
    onSuccess: () => {
      utils.walletBinding.getWallets.invalidate();
    },
  });

  const handleSave = () => {
    updateSettingsMutation.mutate({
      nickname: nickname || undefined,
      notifyDivination,
      notifyHotTokens,
      notifySystem,
      publicHistory,
      allowAnalytics,
    });
  };

  const handleUnbindWallet = (walletId: number) => {
    if (confirm("确定要解绑这个钱包吗？")) {
      unbindWalletMutation.mutate({ walletId });
    }
  };

  if (authLoading || settingsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted-foreground">请先登录</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* 导航栏 */}
      <nav className="border-b border-border/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="text-2xl font-bold glow-text">✨ Luckyscan</div>
          </div>
          <div className="text-sm text-muted-foreground">账号设置</div>
        </div>
      </nav>

      <div className="container py-8 max-w-4xl">
        <h1 className="text-3xl font-bold mb-8 glow-text">账号设置</h1>

        {/* 个人信息 */}
        <Card className="mb-6 bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle>个人信息</CardTitle>
            <CardDescription>管理您的个人资料信息</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="nickname">昵称</Label>
              <Input
                id="nickname"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="输入昵称"
                className="bg-background/50"
              />
            </div>
            <div className="space-y-2">
              <Label>邮箱</Label>
              <Input
                value={user.email || "未设置"}
                disabled
                className="bg-muted/30"
              />
            </div>
          </CardContent>
        </Card>

        {/* 账号绑定 */}
        <Card className="mb-6 bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle>账号绑定</CardTitle>
            <CardDescription>绑定第三方账号和钱包</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Google账号 */}
            <div className="flex items-center justify-between p-4 rounded-lg bg-muted/30">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                  <span className="text-lg">G</span>
                </div>
                <div>
                  <p className="font-medium">Google</p>
                  <p className="text-sm text-muted-foreground">
                    {user.email ? "已绑定" : "未绑定"}
                  </p>
                </div>
              </div>
              {user.email && (
                <Check className="w-5 h-5 text-green-500" />
              )}
            </div>

            {/* X/Twitter账号 */}
            <div className="flex items-center justify-between p-4 rounded-lg bg-muted/30">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                  <span className="text-lg">𝕏</span>
                </div>
                <div>
                  <p className="font-medium">X / Twitter</p>
                  <p className="text-sm text-muted-foreground">未绑定</p>
                </div>
              </div>
              <Button variant="outline" size="sm" disabled>
                绑定
              </Button>
            </div>

            {/* 加密钱包 */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>加密钱包</Label>
                <Button variant="outline" size="sm" disabled>
                  <Wallet className="w-4 h-4 mr-2" />
                  绑定钱包
                </Button>
              </div>
              {walletsLoading ? (
                <div className="flex items-center justify-center p-4">
                  <Loader2 className="w-5 h-5 animate-spin" />
                </div>
              ) : wallets && wallets.length > 0 ? (
                <div className="space-y-2">
                  {wallets.map((wallet) => (
                    <div
                      key={wallet.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/30"
                    >
                      <div className="flex items-center gap-2">
                        <Wallet className="w-4 h-4" />
                        <span className="text-sm font-mono">
                          {wallet.walletAddress.slice(0, 6)}...{wallet.walletAddress.slice(-4)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          ({wallet.chainType.toUpperCase()})
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleUnbindWallet(wallet.id)}
                        disabled={unbindWalletMutation.isPending}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground p-3">暂无绑定的钱包</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* 通知设置 */}
        <Card className="mb-6 bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle>通知设置</CardTitle>
            <CardDescription>管理您接收的通知类型</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>占卜结果通知</Label>
                <p className="text-sm text-muted-foreground">
                  当占卜分析完成时通知您
                </p>
              </div>
              <Switch
                checked={notifyDivination}
                onCheckedChange={setNotifyDivination}
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label>热门代币提醒</Label>
                <p className="text-sm text-muted-foreground">
                  推送当前热门代币信息
                </p>
              </div>
              <Switch
                checked={notifyHotTokens}
                onCheckedChange={setNotifyHotTokens}
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label>系统消息通知</Label>
                <p className="text-sm text-muted-foreground">
                  接收系统更新和重要公告
                </p>
              </div>
              <Switch
                checked={notifySystem}
                onCheckedChange={setNotifySystem}
              />
            </div>
          </CardContent>
        </Card>

        {/* 隐私设置 */}
        <Card className="mb-6 bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle>隐私设置</CardTitle>
            <CardDescription>控制您的数据和隐私</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>公开历史记录</Label>
                <p className="text-sm text-muted-foreground">
                  允许其他用户查看您的占卜历史
                </p>
              </div>
              <Switch
                checked={publicHistory}
                onCheckedChange={setPublicHistory}
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label>允许数据分析</Label>
                <p className="text-sm text-muted-foreground">
                  帮助我们改进产品体验
                </p>
              </div>
              <Switch
                checked={allowAnalytics}
                onCheckedChange={setAllowAnalytics}
              />
            </div>
          </CardContent>
        </Card>

        {/* 保存按钮 */}
        <div className="flex justify-end">
          <Button
            onClick={handleSave}
            disabled={updateSettingsMutation.isPending}
            className="bg-accent hover:bg-accent/90 text-accent-foreground"
          >
            {updateSettingsMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                保存中...
              </>
            ) : (
              "保存设置"
            )}
          </Button>
        </div>
      </div>

      {/* 成功对话框 */}
      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Check className="w-5 h-5 text-green-500" />
              保存成功
            </DialogTitle>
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
