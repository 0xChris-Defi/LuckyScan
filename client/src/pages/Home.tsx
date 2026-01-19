import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import { motion } from "framer-motion";
import { Search, Sparkles, Zap, Eye, Dice6, History as HistoryIcon, Wallet, LogOut, User } from "lucide-react";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ReportDialogV2 from "@/components/ReportDialogV2";
import { useAuth } from "@/_core/hooks/useAuth";


import MiniPriceChart from "@/components/MiniPriceChart";


export default function Home() {
  // The u  // The userAuth hooks provides authentication state
  // To implement login/logout functionality, simply call logout() or redirect to getLoginUrl()
  let { user, loading, error, isAuthenticated, logout } = useAuth();
  

  const [, setLocation] = useLocation();

   const [ca, setCa] = useState("");
  const [searchAddress, setSearchAddress] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  // 使用 tRPC query hook
  const { data: reportData, isLoading, error: queryError } = trpc.divination.generateReport.useQuery(
    { contractAddress: searchAddress! },
    { enabled: !!searchAddress }
  );

  // 保存历史记录 mutation
  const saveHistoryMutation = trpc.history.saveHistory.useMutation();

  // 处理URL参数，支持从收藏列表跳转
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const caParam = params.get('ca');
    if (caParam) {
      setCa(caParam);
      setSearchAddress(caParam);
      // 清除URL参数
      window.history.replaceState({}, '', '/');
    }
  }, []);
  
  // 当数据加载完成时打开弹窗并保存历史记录
  React.useEffect(() => {
    if (reportData && !isLoading) {
      setDialogOpen(true);
      
      // 保存历史记录
      saveHistoryMutation.mutate({
        contractAddress: reportData.token_info.address,
        tokenName: reportData.token_info.name,
        tokenSymbol: reportData.token_info.symbol,
        reportData: JSON.stringify(reportData),
        totalScore: reportData.scores.total_score,
        level: reportData.scores.level,
      });
    }
  }, [reportData, isLoading]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ca.trim()) return;
    setSearchAddress(ca.trim());
  };

  const features = [
    {
      icon: <Sparkles className="w-8 h-8" />,
      title: "六爻排盘",
      description: "基于时间戳的卦象生成，展示本卦、变卦、六亲、世应",
      delay: 0.1,
    },
    {
      icon: <Eye className="w-8 h-8" />,
      title: "梅花易数",
      description: "根据当前时间生成卦象，输出本卦、互卦、变卦及体用关系",
      delay: 0.2,
    },
    {
      icon: <Zap className="w-8 h-8" />,
      title: "塔罗牌",
      description: "随机抽取三张牌（过去、现状、未来），包含正逆位判断",
      delay: 0.3,
    },
    {
      icon: <Dice6 className="w-8 h-8" />,
      title: "占星骰子",
      description: "模拟掷出三颗骰子（行星、星座、宫位），给出占星解读",
      delay: 0.4,
    },
  ];

  // 获取热门代币（使用新的divination.getHotTokens接口）
  const { data: hotTokensData } = trpc.divination.getHotTokens.useQuery();
  
  // 如果没有热门代币，使用默认示例
  const examples = hotTokensData && hotTokensData.length 
    ? hotTokensData.map(t => `$${t.tokenSymbol}`)
    : ["$AOGSTR", "$SOL", "$USDC", "$BONK"];

  return (
    <div className="min-h-screen bg-background bg-grid">
      {/* 背景装饰 */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-secondary/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 right-0 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl" />
      </div>

      {/* 导航栏 */}
      <motion.nav
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 border-b border-border/50 backdrop-blur-sm sticky top-0"
      >
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="text-2xl font-bold glow-text">✨ LuckyScan</div>
          </div>
          <div className="flex items-center gap-4">
            {isAuthenticated && user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="gap-2">
                    <User className="w-4 h-4" />
                    {user.displayName || user.walletAddress?.slice(0, 6) + "..." + user.walletAddress?.slice(-4)}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setLocation("/history")}>
                    <HistoryIcon className="w-4 h-4 mr-2" />
                    历史记录
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => logout()}>
                    <LogOut className="w-4 h-4 mr-2" />
                    登出
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center gap-2">
                {/* RainbowKit钱包连接按钮 */}
                <ConnectButton />
                {/* Google OAuth登录按钮 */}
                <Button
                  variant="outline"
                  className="gap-2"
                  onClick={() => window.location.href = "/auth/google"}
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                  Google
                </Button>
                {/* X (Twitter) OAuth登录按钮 */}
                <Button
                  variant="outline"
                  className="gap-2"
                  onClick={() => window.location.href = "/auth/twitter"}
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                  </svg>
                  X
                </Button>
              </div>
            )}
          </div>
        </div>
      </motion.nav>

      {/* 主容器 */}
      <div className="relative z-10 container py-16">
        {/* 英雄区 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h1 className="text-5xl md:text-6xl font-bold mb-6 leading-tight">
            <span className="glow-text">融合古今智慧</span>
            <br />
            <span className="neon-purple">分析加密未来</span>
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            结合六爻、梅花、塔罗、骰子等传统占卜方法与现代数据分析，
            为您的加密投资提供多维度的玄学视角。
          </p>

          {/* 搜索框 */}
          <motion.form
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            onSubmit={handleSearch}
            className="max-w-2xl mx-auto mb-8"
          >
            <div className="flex gap-2 card-glow rounded-lg p-2 backdrop-blur-sm">
              <Input
                type="text"
                placeholder="输入代币合约地址 (CA)..."
                value={ca}
                onChange={(e) => setCa(e.target.value)}
                className="flex-1 bg-transparent border-0 text-foreground placeholder:text-muted-foreground focus:ring-0"
              />
              <Button
                type="submit"
                disabled={isLoading}
                className="gap-2 bg-accent hover:bg-accent/90 text-accent-foreground"
              >
                  {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-accent-foreground border-t-transparent rounded-full animate-spin" />
                    分析中...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    分析
                  </>
                )}
              </Button>
            </div>
          </motion.form>

          {/* 热门代币卡片 */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mb-8"
          >
            <h3 className="text-lg font-semibold text-center mb-4">
              {hotTokensData && hotTokensData.length ? '🔥 热门代币' : '📊 示例代币'}
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-4xl mx-auto">
               {hotTokensData && hotTokensData.length > 0 ? (
                hotTokensData.map((token) => (
                  <TokenCard
                    key={token.contractAddress}
                    token={token}
                    onClick={() => {
                      setDialogOpen(false); // 关闭弹窗
                      setCa(token.contractAddress); // 更新输入框
                      setTimeout(() => {
                        setSearchAddress(token.contractAddress); // 延迟触发查询
                      }, 100);
                    }}
                  />
                ))
              ) : (
                examples.map((example) => (
                  <button
                    key={example}
                    onClick={() => {
                      setCa(example);
                      setSearchAddress(example);
                    }}
                    className="card-glow rounded-lg p-3 backdrop-blur-sm hover:shadow-lg hover:shadow-accent/20 transition-all text-left"
                  >
                    <div className="text-sm font-bold text-accent mb-1">{example}</div>
                    <div className="text-xs text-muted-foreground">点击分析</div>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>

        {/* 功能介绍 */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.5 }}
          className="mb-16"
        >
          <h2 className="text-3xl font-bold text-center mb-12 glow-text">
            四大占卜方法
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: feature.delay * 0.1 }}
                className="card-glow rounded-lg p-6 backdrop-blur-sm hover:shadow-lg hover:shadow-accent/20 transition-all group"
              >
                <div className="text-4xl mb-4 group-hover:scale-110 transition-transform text-accent">
                  {feature.icon}
                </div>
                <h3 className="text-lg font-bold mb-2 text-foreground">
                  {feature.title}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {feature.description}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* 评分体系 */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.5 }}
          className="mb-16"
        >
          <h2 className="text-3xl font-bold text-center mb-12 glow-text">
            加权评分体系
          </h2>
          <div className="card-glow rounded-lg p-8 backdrop-blur-sm max-w-3xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
              {[
                { name: "六爻", weight: "35%", color: "text-green-400" },
                { name: "梅花", weight: "25%", color: "text-yellow-400" },
                { name: "塔罗", weight: "20%", color: "text-purple-400" },
                { name: "骰子", weight: "20%", color: "text-cyan-400" },
              ].map((item) => (
                <div key={item.name} className="text-center">
                  <div className={`text-2xl font-bold ${item.color} mb-2`}>
                    {item.weight}
                  </div>
                  <p className="text-sm text-muted-foreground">{item.name}</p>
                </div>
              ))}
            </div>

            <div className="border-t border-border/50 pt-6">
              <h3 className="font-bold mb-4 text-foreground">评价等级</h3>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                {[
                  { level: "大吉", range: "80-100", color: "text-green-400" },
                  { level: "吉", range: "60-80", color: "text-green-400" },
                  { level: "中平", range: "40-60", color: "text-yellow-400" },
                  { level: "凶", range: "20-40", color: "text-orange-400" },
                  { level: "大凶", range: "0-20", color: "text-red-500" },
                ].map((item) => (
                  <div
                    key={item.level}
                    className="p-3 bg-muted/30 rounded text-center"
                  >
                    <div className={`font-bold ${item.color}`}>{item.level}</div>
                    <div className="text-xs text-muted-foreground">
                      {item.range}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>

        {/* 免责声明 */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center py-12 border-t border-border/50"
        >
          <p className="text-sm text-muted-foreground max-w-2xl mx-auto">
            <span className="font-bold">⚠️ 免责声明：</span>
            本平台的分析仅供参考，不构成任何投资建议。占卜结果基于传统方法和算法，不代表真实的市场走势。使用本平台进行的任何投资决策所产生的后果，用户需自行承担。
          </p>
        </motion.div>

        {/* 页脚 */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center py-8"
        >
          <p className="text-xs text-muted-foreground">
            © 2024 LuckyScan · 加密货币玄学分析平台
          </p>
        </motion.div>
      </div>

      {/* 报告弹窗 */}
      {reportData && (
        <ReportDialogV2
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          data={reportData}
        />
      )}
    </div>
  );
}

/**
 * 代币卡片组件，展示代币名称和价格趋势图
 */
interface TokenCardProps {
  token: {
    tokenSymbol: string | null;
    tokenName: string | null;
    contractAddress: string;
    queryCount?: number | null;
    priceData?: {
      currentPrice: string | null;
      priceChange24h: string | null;
      priceHistory: string | null;
      fromCache: boolean;
      cachedAt: number;
      dataAge: string;
    } | null;
  };
  onClick: () => void;
}

function TokenCard({ token, onClick }: TokenCardProps) {
  // 获取价格历史数据（用于K线图）
  const { data: priceHistoryData } = trpc.history.getTokenPriceHistory.useQuery(
    { contractAddress: token.contractAddress },
    { staleTime: 5 * 60 * 1000, enabled: !!token.contractAddress } // 5分钟缓存
  );

  return (
    <button
      onClick={onClick}
      className="card-glow rounded-lg p-3 backdrop-blur-sm hover:shadow-lg hover:shadow-accent/20 transition-all text-left group relative"
    >
      {/* 代币名称和查询次数 */}
      <div className="flex items-center justify-between mb-2">
        <div className="text-sm font-bold text-accent group-hover:text-accent/80 transition-colors">
          ${token.tokenSymbol || '未知'}
        </div>
        {token.queryCount && token.queryCount > 0 && (
          <div className="text-[10px] px-1.5 py-0.5 rounded bg-accent/20 text-accent font-semibold">
            🔥 {token.queryCount}
          </div>
        )}
      </div>

      {/* 价格趋势图 */}
      {priceHistoryData?.prices && priceHistoryData.prices.length > 0 ? (
        <div>
          <MiniPriceChart prices={priceHistoryData.prices} width={140} height={50} />
          {/* 价格信息 */}
          <div className="flex items-center justify-between mt-1">
            <div className="text-[10px] text-muted-foreground">
              ${token.priceData?.currentPrice ? parseFloat(token.priceData.currentPrice).toFixed(6) : '-'}
            </div>
            {token.priceData?.priceChange24h && (
              <div className={`text-[10px] font-semibold ${
                parseFloat(token.priceData.priceChange24h) >= 0 ? 'text-green-400' : 'text-red-400'
              }`}>
                {parseFloat(token.priceData.priceChange24h) >= 0 ? '+' : ''}
                {parseFloat(token.priceData.priceChange24h).toFixed(2)}%
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="h-[50px] flex items-center justify-center">
          <div className="text-xs text-muted-foreground">暂无价格数据</div>
        </div>
      )}

      {/* 缓存时间标识 */}
      {token.priceData?.fromCache && token.priceData?.dataAge && (
        <div className="text-[9px] text-muted-foreground/60 mt-1">
          {token.priceData.dataAge}
        </div>
      )}

      {/* 代币全名 */}
      <div className="text-xs text-muted-foreground mt-1 truncate">
        {token.tokenName || '未知代币'}
      </div>
    </button>
  );
}
