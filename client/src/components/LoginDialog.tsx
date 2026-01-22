import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Wallet, Loader2, AlertCircle } from "lucide-react";
import { useConnectModal } from "@rainbow-me/rainbowkit";
import { useAccount, useSignMessage } from "wagmi";
import { useEffect, useRef, useState } from "react";
import { redirectToOAuthLogin, type OAuthProvider } from "@/lib/oauth";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface LoginDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function LoginDialog({ open, onOpenChange }: LoginDialogProps) {
  const { address, isConnected } = useAccount();
  const { signMessageAsync } = useSignMessage();
  const { openConnectModal } = useConnectModal();
  const utils = trpc.useUtils();

  // ✅ 修复：将useMutation移到组件顶层，符合React Hooks规则
  const getNonceMutation = trpc.walletAuth.getNonce.useMutation();
  const loginMutation = trpc.walletAuth.login.useMutation();

  // 使用ref跟踪是否已经尝试过登录，避免重复触发
  const hasAttemptedLogin = useRef(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  // 记录是否正在连接钱包，用于自动重新打开Dialog
  const [isConnectingWallet, setIsConnectingWallet] = useState(false);

  // ✅ 修复：当Dialog打开时，重置登录状态
  useEffect(() => {
    if (open) {
      hasAttemptedLogin.current = false;
      setIsLoggingIn(false);
      setLoginError(null);
    }
  }, [open]);

  // 钱包连接后自动触发签名登录
  useEffect(() => {
    // 如果正在连接钱包且钱包已连接，重新打开Dialog
    if (isConnectingWallet && isConnected && address) {
      setIsConnectingWallet(false);
      onOpenChange(true);
    }

    if (
      !open ||
      !isConnected ||
      !address ||
      hasAttemptedLogin.current ||
      isLoggingIn
    ) {
      return;
    }

    console.log("[LoginDialog] Wallet connected, starting login flow");
    handleWalletLogin();
  }, [open, isConnected, address, isConnectingWallet]);

  const handleWalletLogin = async () => {
    if (!address || isLoggingIn) return;

    hasAttemptedLogin.current = true;
    setIsLoggingIn(true);
    setLoginError(null);

    try {
      console.log("[LoginDialog] Step 1: Getting nonce for address:", address);

      // 1. 获取nonce
      const { nonce } = await getNonceMutation.mutateAsync({ address });
      console.log("[LoginDialog] Step 2: Got nonce, requesting signature");

      // 2. 请求用户签名
      const message = `欢迎登录 LuckyScan!\n\n此签名用于验证您的钱包地址。\n\n随机码: ${nonce}\n\n签名不会产生任何费用。`;
      const signature = await signMessageAsync({ message });
      console.log("[LoginDialog] Step 3: Got signature, verifying login");

      // 3. 验证签名并登录
      await loginMutation.mutateAsync({
        address,
        signature,
        message,
      });
      console.log("[LoginDialog] Step 4: Login successful");

      // 4. 关闭弹窗
      onOpenChange(false);

      // 5. 无刷新更新用户状态
      await utils.auth.me.invalidate();

      // 6. 显示成功提示
      toast.success(`欢迎回来，${address.slice(0, 6)}...${address.slice(-4)}！`);
    } catch (error) {
      // 错误已在hook中处理，但我们需要重置标记以允许重试
      console.error("[LoginDialog] Login failed:", error);
      hasAttemptedLogin.current = false;
      const errorMessage = error instanceof Error ? error.message : "登录失败";
      setLoginError(errorMessage);

      // 显示错误提示
      toast.error(errorMessage);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleRetryLogin = () => {
    hasAttemptedLogin.current = false;
    setLoginError(null);
    handleWalletLogin();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>登录 LuckyScan</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* 钱包登录区域 */}
          <div className="space-y-3">
            <p className="text-sm font-medium text-muted-foreground">
              连接钱包登录
            </p>

            {isLoggingIn ? (
              <Button variant="default" className="w-full" disabled>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                登录中...
              </Button>
            ) : loginError ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-destructive">
                  <AlertCircle className="h-4 w-4" />
                  <span>{loginError}</span>
                </div>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleRetryLogin}
                >
                  重试
                </Button>
              </div>
            ) : !isConnected ? (
              <Button
                variant="default"
                className="w-full"
                onClick={() => {
                  // 标记正在连接钱包
                  setIsConnectingWallet(true);
                  // 临时关闭Dialog，避免遮罩层冲突
                  onOpenChange(false);
                  // 打开RainbowKit Modal
                  openConnectModal?.();
                }}
              >
                <Wallet className="mr-2 h-4 w-4" />
                连接钱包
              </Button>
            ) : (
              <Button
                variant="default"
                className="w-full"
                onClick={handleWalletLogin}
              >
                <Wallet className="mr-2 h-4 w-4" />
                使用 {address?.slice(0, 6)}...{address?.slice(-4)} 登录
              </Button>
            )}
          </div>

          {/* 分隔线 */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">
                或
              </span>
            </div>
          </div>

          {/* 社交登录区域 */}
          <div className="space-y-3">
            <p className="text-sm font-medium text-muted-foreground">
              社交账号登录
            </p>

            {/* Google 和 Twitter 并排 */}
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                onClick={() => redirectToOAuthLogin("google")}
              >
                <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Google
              </Button>

              <Button
                variant="outline"
                onClick={() => redirectToOAuthLogin("twitter")}
              >
                <svg
                  className="mr-2 h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
                Twitter
              </Button>
            </div>

            {/* Telegram 单独一行 */}
            <Button
              variant="outline"
              className="w-full"
              onClick={() => redirectToOAuthLogin("telegram")}
            >
              <svg
                className="mr-2 h-4 w-4"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z" />
              </svg>
              Telegram
            </Button>
          </div>

          {/* 底部说明 */}
          <p className="text-xs text-center text-muted-foreground">
            连接钱包后需要签名验证身份
            <br />
            签名不会产生任何费用
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
