import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { SiweMessage } from 'siwe';

/**
 * 钱包登录Hook
 * 封装完整的钱包登录流程：获取nonce → 签名 → 验证登录
 */
export function useWalletLogin() {
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getNonceMutation = trpc.walletAuth.getNonce.useMutation();
  const loginMutation = trpc.walletAuth.login.useMutation();
  const utils = trpc.useUtils();

  /**
   * 执行钱包登录流程
   * @param address 钱包地址（EVM格式：0x...）
   * @param signMessageAsync RainbowKit提供的签名函数
   */
  const loginWithWallet = async (
    address: string,
    signMessageAsync: (args: { message: string }) => Promise<string>
  ) => {
    setIsLoggingIn(true);
    setError(null);

    try {
      // 步骤1：获取nonce
      toast.info('正在准备签名...');
      const { nonce } = await getNonceMutation.mutateAsync({ address });

      // 步骤2：生成SIWE标准消息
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

      // 步骤3：请求用户签名
      toast.info('请在钱包中确认签名');
      let signature: string;
      try {
        signature = await signMessageAsync({ message });
      } catch (signError) {
        console.error('[WalletLogin] Signature rejected:', signError);
        throw new Error('签名被拒绝，请重试');
      }

      // 步骤3：验证签名并登录
      toast.info('正在验证签名...');
      const result = await loginMutation.mutateAsync({
        address,
        signature,
        message,
      });

      if (result.success) {
        // 步骤4：刷新用户状态
        await utils.auth.me.invalidate();
        
        toast.success(`登录成功！欢迎 ${result.user.displayName}`);
        return result.user;
      } else {
        throw new Error('登录失败，请重试');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '登录失败，请重试';
      setError(errorMessage);
      toast.error(errorMessage);
      console.error('[WalletLogin] Error:', err);
      throw err;
    } finally {
      setIsLoggingIn(false);
    }
  };

  return {
    loginWithWallet,
    isLoggingIn,
    error,
  };
}
