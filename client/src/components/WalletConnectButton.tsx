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
import { Wallet } from 'lucide-react';

export function WalletConnectButton() {
  const [open, setOpen] = useState(false);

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
                              onClick={openConnectModal}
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
              <WalletMultiButton className="!w-full !bg-transparent !border !border-input !text-foreground hover:!bg-accent hover:!text-accent-foreground !h-10 !rounded-md !text-sm !font-medium" />
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
