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
import { SiweMessage } from "siwe";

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

      // 2. 生成SIWE标准消息
      const domain = window.location.host;
      const origin = window.location.origin;
      const siweMessage = new SiweMessage({
        domain,
        address,
        statement: '欢迎登录 LuckyScan！请签名此消息以验证您的钱包地址。签名不会产生任何费用。',
        uri: origin,
        version: '1',
        chainId: 1, // Ethereum mainnet
        nonce,
      });
      const message = siweMessage.prepareMessage();
      console.log("[LoginDialog] Generated SIWE message:", message);

      // 3. 请求用户签名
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

          {/* OAuth登录维护提示 */}
          <div className="rounded-lg border border-yellow-500/20 bg-yellow-500/5 p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-yellow-500 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-yellow-600 dark:text-yellow-500">
                  OAuth登录暂时维护中
                </p>
                <p className="text-xs text-muted-foreground">
                  Google、Twitter、Telegram登录功能正在维护，请使用钱包登录。预计很快恢复。
                </p>
              </div>
            </div>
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
