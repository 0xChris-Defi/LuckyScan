import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { Wallet, Loader2 } from "lucide-react";
import { useWalletLogin } from "@/hooks/useWalletLogin";
import { useAccount, useSignMessage } from "wagmi";
import { useEffect, useRef, useState } from "react";

interface LoginDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function LoginDialog({ open, onOpenChange }: LoginDialogProps) {
  const { address, isConnected } = useAccount();
  const { signMessageAsync } = useSignMessage();
  const { loginWithWallet, isLoggingIn } = useWalletLogin();
  
  // 使用ref跟踪是否已经尝试过登录，避免重复触发
  const hasAttemptedLogin = useRef(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // 当钱包连接成功后，自动触发登录流程（只触发一次）
  useEffect(() => {
    if (isConnected && address && open && !isLoggingIn && !hasAttemptedLogin.current) {
      hasAttemptedLogin.current = true;
      handleWalletLogin();
    }
    
    // 当弹窗关闭时，重置登录尝试标记
    if (!open) {
      hasAttemptedLogin.current = false;
      setLoginError(null);
    }
  }, [isConnected, address, open, isLoggingIn]);

  const handleWalletLogin = async () => {
    if (!address || !signMessageAsync) {
      return;
    }

    setLoginError(null);
    
    try {
      console.log('[LoginDialog] Starting wallet login for address:', address);
      await loginWithWallet(address, signMessageAsync);
      console.log('[LoginDialog] Login successful');
      
      // 登录成功后关闭弹窗
      onOpenChange(false);
      // 刷新页面以更新用户状态
      setTimeout(() => {
        window.location.reload();
      }, 500);
    } catch (error) {
      // 错误已在hook中处理，但我们需要重置标记以允许重试
      console.error('[LoginDialog] Login failed:', error);
      hasAttemptedLogin.current = false;
      setLoginError(error instanceof Error ? error.message : '登录失败');
    }
  };

  const handleWalletConnect = (openConnectModal: () => void) => {
    // 先关闭LoginDialog，然后打开RainbowKit Modal
    onOpenChange(false);
    // 等待Dialog关闭动画完成
    setTimeout(() => {
      openConnectModal();
    }, 200);
  };
  
  const handleRetryLogin = () => {
    hasAttemptedLogin.current = false;
    setLoginError(null);
    handleWalletLogin();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl">连接钱包登录</DialogTitle>
        </DialogHeader>
        
        <div className="flex flex-col gap-3 py-4">
          {/* 钱包登录选项 */}
          <div className="card-glow rounded-lg p-4 hover:shadow-lg hover:shadow-accent/20 transition-all">
            <div className="flex items-center gap-4">
              <div className="flex-shrink-0 w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center">
                <Wallet className="w-6 h-6 text-accent" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground mb-1">钱包登录</h3>
                <p className="text-sm text-muted-foreground">连接MetaMask、Phantom等钱包</p>
              </div>
            </div>
            <div className="mt-3">
              <ConnectButton.Custom>
                {({ account, chain, openConnectModal, openAccountModal, mounted }) => {
                  const ready = mounted;
                  const connected = ready && account && chain;

                  return (
                    <div className="flex flex-col gap-2">
                      <div className="flex gap-2">
                        {connected ? (
                          <>
                            {isLoggingIn ? (
                              <Button
                                disabled
                                variant="outline"
                                className="flex-1"
                              >
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                登录中...
                              </Button>
                            ) : (
                              <>
                                <Button
                                  onClick={() => {
                                    onOpenChange(false);
                                    setTimeout(() => openAccountModal(), 200);
                                  }}
                                  variant="outline"
                                  className="flex-1"
                                >
                                  {account.displayName}
                                </Button>
                                <Button
                                  onClick={() => {
                                    onOpenChange(false);
                                    setTimeout(() => openAccountModal(), 200);
                                  }}
                                  variant="destructive"
                                  size="sm"
                                >
                                  断开
                                </Button>
                              </>
                            )}
                          </>
                        ) : (
                          <Button
                            onClick={() => handleWalletConnect(openConnectModal)}
                            variant="outline"
                            className="w-full"
                            disabled={!ready}
                          >
                            连接钱包
                          </Button>
                        )}
                      </div>
                      
                      {/* 显示错误信息和重试按钮 */}
                      {loginError && connected && !isLoggingIn && (
                        <div className="flex flex-col gap-2">
                          <p className="text-xs text-red-500 text-center">{loginError}</p>
                          <Button
                            onClick={handleRetryLogin}
                            variant="outline"
                            size="sm"
                            className="w-full"
                          >
                            重试登录
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                }}
              </ConnectButton.Custom>
            </div>
          </div>

          <div className="text-center text-xs text-muted-foreground mt-2">
            <p>连接钱包后需要签名验证身份</p>
            <p className="mt-1">签名不会产生任何费用</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
