import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { Wallet, Loader2, Mail } from "lucide-react";
import { useWalletLogin } from "@/hooks/useWalletLogin";
import { useAccount, useSignMessage } from "wagmi";
import { useEffect, useRef, useState } from "react";
import { redirectToOAuthLogin, type OAuthProvider } from "@/lib/oauth";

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

  const handleOAuthLogin = (provider: OAuthProvider) => {
    // 关闭弹窗后跳转到OAuth登录
    onOpenChange(false);
    setTimeout(() => {
      redirectToOAuthLogin(provider);
    }, 200);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl">登录 LuckyScan</DialogTitle>
        </DialogHeader>
        
        <div className="flex flex-col gap-3 py-4">
          {/* 钱包登录选项 */}
          <div className="card-glow rounded-lg p-4 hover:shadow-lg hover:shadow-accent/20 transition-all">
            <div className="flex items-center gap-4 mb-3">
              <div className="flex-shrink-0 w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center">
                <Wallet className="w-6 h-6 text-accent" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground mb-1">钱包登录</h3>
                <p className="text-sm text-muted-foreground">连接MetaMask、Phantom等钱包</p>
              </div>
            </div>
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

          {/* 分隔线 */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border/50" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">或使用</span>
            </div>
          </div>

          {/* OAuth登录选项 */}
          <div className="grid grid-cols-2 gap-3">
            {/* Google登录 */}
            <Button
              onClick={() => handleOAuthLogin("google")}
              variant="outline"
              className="w-full"
            >
              <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Google
            </Button>

            {/* X (Twitter)登录 */}
            <Button
              onClick={() => handleOAuthLogin("twitter")}
              variant="outline"
              className="w-full"
            >
              <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
              </svg>
              X
            </Button>

            {/* Telegram登录 */}
            <Button
              onClick={() => handleOAuthLogin("telegram")}
              variant="outline"
              className="w-full"
            >
              <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.562 8.161c-.18 1.897-.962 6.502-1.359 8.627-.168.9-.5 1.201-.82 1.23-.697.064-1.226-.461-1.901-.903-1.056-.693-1.653-1.124-2.678-1.8-1.185-.781-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.015-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.139-5.062 3.345-.479.329-.913.489-1.302.481-.428-.009-1.252-.242-1.865-.442-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.831-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635.099-.002.321.023.465.141.121.099.154.232.17.326.016.094.036.308.02.475z"/>
              </svg>
              Telegram
            </Button>

            {/* GitHub登录 */}
            <Button
              onClick={() => handleOAuthLogin("github")}
              variant="outline"
              className="w-full"
            >
              <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
              </svg>
              GitHub
            </Button>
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
