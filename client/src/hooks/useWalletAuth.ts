import { useAccount, useSignMessage } from 'wagmi';
import { useWallet } from '@solana/wallet-adapter-react';
import { trpc } from '@/lib/trpc';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import bs58 from 'bs58';

export function useWalletAuth() {
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // EVM钱包状态
  const { address: evmAddress, isConnected: evmConnected } = useAccount();
  const { signMessageAsync: signEvmMessage } = useSignMessage();

  // Solana钱包状态
  const { publicKey: solanaPublicKey, connected: solanaConnected, signMessage: signSolanaMessage } = useWallet();

  // tRPC mutations
  const utils = trpc.useUtils();
  const getNonceMutation = trpc.walletAuth.getWalletNonce.useMutation();
  const walletLoginMutation = trpc.walletAuth.walletLogin.useMutation();

  // EVM钱包登录
  const loginWithEvm = async () => {
    if (!evmAddress || !evmConnected) {
      toast.error('请先连接EVM钱包');
      return;
    }

    setIsLoggingIn(true);
    try {
      // 1. 获取nonce
      const { nonce } = await getNonceMutation.mutateAsync({
        walletAddress: evmAddress,
        chainType: 'evm',
      });

      // 2. 签名消息
      const message = `LuckyScan 登录验证\n\n钱包地址: ${evmAddress}\nNonce: ${nonce}\n\n请签名以验证您的钱包所有权。`;
      const signature = await signEvmMessage({ message });

      // 3. 验证签名并登录
      const result = await walletLoginMutation.mutateAsync({
        walletAddress: evmAddress,
        chainType: 'evm',
        signature,
        message,
      });

      if (result.success) {
        toast.success('登录成功，欢迎使用LuckyScan！');
        // 刷新页面以更新认证状态
        window.location.reload();
      }
    } catch (error: any) {
      console.error('EVM钱包登录失败:', error);
      toast.error(error.message || '登录失败，请重试');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Solana钱包登录
  const loginWithSolana = async () => {
    if (!solanaPublicKey || !solanaConnected || !signSolanaMessage) {
      toast.error('请先连接Solana钱包');
      return;
    }

    setIsLoggingIn(true);
    try {
      const walletAddress = solanaPublicKey.toBase58();

      // 1. 获取nonce
      const { nonce } = await getNonceMutation.mutateAsync({
        walletAddress,
        chainType: 'solana',
      });

      // 2. 签名消息
      const message = `LuckyScan 登录验证\n\n钱包地址: ${walletAddress}\nNonce: ${nonce}\n\n请签名以验证您的钱包所有权。`;
      const messageBytes = new TextEncoder().encode(message);
      const signatureBytes = await signSolanaMessage(messageBytes);
      const signature = bs58.encode(signatureBytes);

      // 3. 验证签名并登录
      const result = await walletLoginMutation.mutateAsync({
        walletAddress,
        chainType: 'solana',
        signature,
        message,
      });

      if (result.success) {
        toast.success('登录成功，欢迎使用LuckyScan！');
        // 刷新页面以更新认证状态
        window.location.reload();
      }
    } catch (error: any) {
      console.error('Solana钱包登录失败:', error);
      toast.error(error.message || '登录失败，请重试');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // 自动登录：当钱包连接后自动触发登录
  useEffect(() => {
    if (evmConnected && evmAddress && !isLoggingIn) {
      loginWithEvm();
    }
  }, [evmConnected, evmAddress]);

  useEffect(() => {
    if (solanaConnected && solanaPublicKey && !isLoggingIn) {
      loginWithSolana();
    }
  }, [solanaConnected, solanaPublicKey]);

  return {
    isLoggingIn,
    loginWithEvm,
    loginWithSolana,
    evmAddress,
    evmConnected,
    solanaAddress: solanaPublicKey?.toBase58(),
    solanaConnected,
  };
}
