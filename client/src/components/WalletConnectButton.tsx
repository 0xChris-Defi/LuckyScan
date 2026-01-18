import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Wallet, History, Settings, LogOut, Loader2 } from 'lucide-react';
import { useAccount } from 'wagmi';
import { useAuth } from '@/_core/hooks/useAuth';
import { useWalletAuth } from '@/hooks/useWalletAuth';
import { useLocation } from 'wouter';

export function WalletConnectButton() {
  const [open, setOpen] = useState(false);
  const [, setLocation] = useLocation();
  
  // 钱包状态
  const { address: evmAddress, isConnected: evmConnected } = useAccount();
  const { publicKey: solanaPublicKey, connected: solanaConnected } = useWallet();
  const { isLoggingIn } = useWalletAuth();
  
  // 用户认证状态
  const { user, isAuthenticated, logout } = useAuth();

  // 如果已登录，显示用户菜单
  if (isAuthenticated && user) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            className="gap-2 bg-background/50 border-accent/50 hover:bg-accent/10"
          >
            <Wallet className="w-4 h-4" />
            <span className="hidden sm:inline">
              {user.name || `${user.openId.slice(0, 6)}...${user.openId.slice(-4)}`}
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuLabel>我的账户</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setLocation('/history')}>
            <History className="w-4 h-4 mr-2" />
            历史记录
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setLocation('/wallet-management')}>
            <Settings className="w-4 h-4 mr-2" />
            钱包管理
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => logout()}>
            <LogOut className="w-4 h-4 mr-2" />
            登出
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  // 如果正在登录，显示loading状态
  if (isLoggingIn) {
    return (
      <Button
        disabled
        className="gap-2 bg-gradient-to-r from-purple-600 to-blue-600"
      >
        <Loader2 className="w-4 h-4 animate-spin" />
        登录中...
      </Button>
    );
  }

  // 如果钱包已连接但未登录（正在等待签名）
  if ((evmConnected && evmAddress) || (solanaConnected && solanaPublicKey)) {
    return (
      <Button
        disabled
        className="gap-2 bg-gradient-to-r from-purple-600 to-blue-600"
      >
        <Loader2 className="w-4 h-4 animate-spin" />
        请签名...
      </Button>
    );
  }

  // 未连接钱包，显示连接按钮
  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        size="default"
        className="gap-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-medium px-6"
      >
        <Wallet className="w-4 h-4" />
        连接钱包
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>选择钱包类型</DialogTitle>
            <DialogDescription>
              选择您想要连接的钱包类型：EVM链（以太坊、Polygon等）或Solana链
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* EVM钱包 */}
            <div className="space-y-2">
              <h3 className="text-sm font-medium">EVM链钱包</h3>
              <p className="text-xs text-muted-foreground mb-2">
                支持MetaMask、WalletConnect、Coinbase Wallet等
              </p>
              <ConnectButton.Custom>
                {({
                  account,
                  chain,
                  openAccountModal,
                  openChainModal,
                  openConnectModal,
                  authenticationStatus,
                  mounted,
                }) => {
                  const ready = mounted && authenticationStatus !== 'loading';
                  const connected =
                    ready &&
                    account &&
                    chain &&
                    (!authenticationStatus ||
                      authenticationStatus === 'authenticated');

                  return (
                    <div
                      {...(!ready && {
                        'aria-hidden': true,
                        style: {
                          opacity: 0,
                          pointerEvents: 'none',
                          userSelect: 'none',
                        },
                      })}
                    >
                      {(() => {
                        if (!connected) {
                          return (
                            <Button
                              onClick={() => {
                                openConnectModal();
                                setOpen(false); // 关闭选择对话框
                              }}
                              type="button"
                              className="w-full"
                              variant="outline"
                            >
                              连接EVM钱包
                            </Button>
                          );
                        }

                        if (chain.unsupported) {
                          return (
                            <Button
                              onClick={openChainModal}
                              type="button"
                              className="w-full"
                              variant="destructive"
                            >
                              切换网络
                            </Button>
                          );
                        }

                        return (
                          <div className="flex gap-2">
                            <Button
                              onClick={openChainModal}
                              type="button"
                              variant="outline"
                              className="flex-1"
                            >
                              {chain.hasIcon && (
                                <div
                                  style={{
                                    background: chain.iconBackground,
                                    width: 12,
                                    height: 12,
                                    borderRadius: 999,
                                    overflow: 'hidden',
                                    marginRight: 4,
                                  }}
                                >
                                  {chain.iconUrl && (
                                    <img
                                      alt={chain.name ?? 'Chain icon'}
                                      src={chain.iconUrl}
                                      style={{ width: 12, height: 12 }}
                                    />
                                  )}
                                </div>
                              )}
                              {chain.name}
                            </Button>

                            <Button
                              onClick={openAccountModal}
                              type="button"
                              variant="outline"
                              className="flex-1"
                            >
                              {account.displayName}
                            </Button>
                          </div>
                        );
                      })()}
                    </div>
                  );
                }}
              </ConnectButton.Custom>
            </div>

            {/* Solana钱包 */}
            <div className="space-y-2">
              <h3 className="text-sm font-medium">Solana链钱包</h3>
              <p className="text-xs text-muted-foreground mb-2">
                支持Phantom、Solflare等
              </p>
              <WalletMultiButton 
                className="!w-full !bg-transparent !border !border-input !text-foreground hover:!bg-accent hover:!text-accent-foreground !h-10 !rounded-md !text-sm !font-medium"
                onClick={() => setOpen(false)} // 关闭选择对话框
              />
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
