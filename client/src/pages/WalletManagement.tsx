import React, { useState } from 'react';
import { useAuth } from '@/_core/hooks/useAuth';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Wallet, Trash2, Plus, ArrowLeft } from 'lucide-react';
import { useLocation } from 'wouter';
import { WalletConnectButton } from '@/components/WalletConnectButton';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export default function WalletManagement() {
  const [, setLocation] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const [unbindingWallet, setUnbindingWallet] = useState<string | null>(null);

  // 获取用户钱包列表
  const { data: wallets, isLoading, refetch } = trpc.walletAuth.getUserWallets.useQuery(
    undefined,
    { enabled: isAuthenticated }
  );

  // 解绑钱包mutation
  const unbindMutation = trpc.walletAuth.unbindWallet.useMutation({
    onSuccess: () => {
      toast.success('钱包解绑成功');
      refetch();
      setUnbindingWallet(null);
    },
    onError: (error) => {
      toast.error(error.message || '解绑失败，请重试');
    },
  });

  const handleUnbind = (walletAddress: string, chainType: 'evm' | 'solana') => {
    unbindMutation.mutate({ walletAddress, chainType });
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const getChainBadge = (chainType: string) => {
    if (chainType === 'evm') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
          EVM
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
        Solana
      </span>
    );
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>需要登录</CardTitle>
            <CardDescription>请先登录以管理您的钱包</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => setLocation('/')} className="w-full">
              返回首页
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* 导航栏 */}
      <nav className="border-b border-border/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLocation('/')}
              className="gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              返回首页
            </Button>
            <div className="text-xl font-bold">钱包管理</div>
          </div>
          <div className="text-sm text-muted-foreground">{user?.name || '用户'}</div>
        </div>
      </nav>

      {/* 主内容 */}
      <div className="container py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* 添加钱包卡片 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="w-5 h-5" />
                添加新钱包
              </CardTitle>
              <CardDescription>
                连接您的EVM或Solana钱包以绑定到当前账户
              </CardDescription>
            </CardHeader>
            <CardContent>
              <WalletConnectButton />
            </CardContent>
          </Card>

          {/* 已绑定钱包列表 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wallet className="w-5 h-5" />
                已绑定钱包 ({wallets?.length || 0})
              </CardTitle>
              <CardDescription>
                管理您已绑定的钱包地址
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8 text-muted-foreground">
                  加载中...
                </div>
              ) : wallets && wallets.length > 0 ? (
                <div className="space-y-3">
                  {wallets.map((wallet) => (
                    <div
                      key={`${wallet.chainType}-${wallet.walletAddress}`}
                      className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-accent/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <Wallet className="w-5 h-5 text-muted-foreground" />
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <code className="text-sm font-mono">
                              {formatAddress(wallet.walletAddress)}
                            </code>
                            {getChainBadge(wallet.chainType)}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            绑定时间: {new Date(wallet.createdAt).toLocaleString('zh-CN')}
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setUnbindingWallet(`${wallet.chainType}:${wallet.walletAddress}`)}
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Wallet className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>暂无绑定的钱包</p>
                  <p className="text-sm">点击上方按钮添加您的第一个钱包</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 说明卡片 */}
          <Card>
            <CardHeader>
              <CardTitle>关于钱包绑定</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>• 您可以绑定多个钱包地址到同一个账户</p>
              <p>• 支持EVM链（以太坊、Polygon等）和Solana链</p>
              <p>• 绑定后可以使用任意钱包登录此账户</p>
              <p>• 解绑钱包不会影响您的账户数据</p>
              <p>• 建议至少保留一个登录方式（邮箱或钱包）</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 解绑确认对话框 */}
      <AlertDialog
        open={!!unbindingWallet}
        onOpenChange={(open) => !open && setUnbindingWallet(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认解绑钱包？</AlertDialogTitle>
            <AlertDialogDescription>
              解绑后，您将无法使用此钱包登录账户。此操作可以随时撤销（重新绑定）。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (unbindingWallet) {
                  const [chainType, ...addressParts] = unbindingWallet.split(':');
                  const walletAddress = addressParts.join(':');
                  handleUnbind(walletAddress, chainType as 'evm' | 'solana');
                }
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              确认解绑
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
