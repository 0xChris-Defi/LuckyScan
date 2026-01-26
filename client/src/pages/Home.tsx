import React, { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { motion } from "framer-motion";
import { Search, Sparkles, Zap, Eye, Dice6, Twitter, Send, Github } from "lucide-react";
import { validateContractAddress, getValidationErrorMessage } from "@shared/addressValidator";
import { LoginDialog } from "@/components/LoginDialog";
import { UserProfileButton } from "@/components/UserProfileButton";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ReportDialogV2 from "@/components/ReportDialogV2";
import { useAuth } from "@/_core/hooks/useAuth";


import MiniPriceChart from "@/components/MiniPriceChart";
import BottomSocialBar from "@/components/BottomSocialBar";
import Footer from "@/components/Footer";


export default function Home() {
  // The u  // The userAuth hooks provides authentication state
  // To implement login/logout functionality, simply call logout() or redirect to getLoginUrl()
  let { user, loading, error, isAuthenticated, logout } = useAuth();
  

  const [, setLocation] = useLocation();
  const [loginDialogOpen, setLoginDialogOpen] = useState(false);

  const [ca, setCa] = useState<string | null>(null);
  const [searchAddress, setSearchAddress] = useState<string>("");
  const [hotTokensOffset, setHotTokensOffset] = useState<number>(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [validationError, setValidationError] = useState<string>("");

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
  
  // 当查询失败时，清空 searchAddress 以便重新查询
  React.useEffect(() => {
    if (queryError && searchAddress) {
      console.error("[Home] 查询失败:", queryError);
      // 清空 searchAddress，允许用户重新尝试
      setSearchAddress("");
    }
  }, [queryError, searchAddress]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCa = ca.trim();
    if (!trimmedCa) return;
    
    // 验证地址格式
    const validationResult = validateContractAddress(trimmedCa);
    if (!validationResult.isValid) {
      setValidationError(getValidationErrorMessage(validationResult));
      return;
    }
    
    // 清除错误并开始查询
    setValidationError("");
    
    // 如果是相同的地址，先清空再重新设置，强制重新触发查询
    if (searchAddress === trimmedCa) {
      setSearchAddress("");
      // 使用 setTimeout 确保状态更新完成后再设置新值
      setTimeout(() => {
        setSearchAddress(trimmedCa);
      }, 0);
    } else {
      setSearchAddress(trimmedCa);
    }
  };
  
  // 实时验证CA地址输入
  const handleCaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setCa(value);
    
    // 如果输入为空，清除错误
    if (!value.trim()) {
      setValidationError("");
      return;
    }
    
    // 如果长度足够，实时验证
    if (value.trim().length >= 32) {
      const validationResult = validateContractAddress(value.trim());
      if (!validationResult.isValid) {
        setValidationError(getValidationErrorMessage(validationResult));
      } else {
        setValidationError("");
      }
    } else {
      setValidationError("");
    }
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

  // 获取热门代币
  const { data: hotTokensData, isLoading: isLoadingHotTokens } =
    trpc.divination.getHotTokens.useQuery({ offset: hotTokensOffset });
  
  // 换一换热门代币
  const handleRefreshHotTokens = () => {
    setHotTokensOffset(prev => prev + 8);
  };

  return (
    <>
      <BottomSocialBar />
      <div className="min-h-screen bg-background bg-grid">
      {/* 背景装饰 */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-secondary/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 right-0 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl" />
      </div>

      {/* 导航栏 */}
      <nav
        className="sticky top-0 z-50 border-b border-border/50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80"
      >
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="text-2xl font-bold glow-text">✨ LuckyScan</div>
          </div>
          <div className="flex items-center gap-4">
            {/* 社交媒体图标 */}
            <div className="hidden md:flex items-center gap-3">
              <a
                href="https://x.com/luckyscan_ai"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#00ff88]/70 hover:text-[#00ff88] transition-colors"
                aria-label="X / Twitter"
              >
                <Twitter className="w-5 h-5" />
              </a>
              <a
                href="https://t.me/LuckyScan_TG_bot"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#00ff88]/70 hover:text-[#00ff88] transition-colors"
                aria-label="Telegram"
              >
                <Send className="w-5 h-5" />
              </a>
              <a
                href="https://github.com/0xChris-Defi/LuckyScan"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#00ff88]/70 hover:text-[#00ff88] transition-colors"
                aria-label="GitHub"
              >
                <Github className="w-5 h-5" />
              </a>
            </div>
            
            {isAuthenticated && user ? (
              <UserProfileButton />
            ) : (
              <Button
                variant="default"
                onClick={() => setLoginDialogOpen(true)}
                className="bg-accent hover:bg-accent/90 text-accent-foreground"
              >
                登录
              </Button>
            )}
          </div>
        </div>
      </nav>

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
            <div className="space-y-2">
              <div className="flex gap-2 card-glow rounded-lg p-2 backdrop-blur-sm">
                <Input
                  type="text"
                  placeholder="输入代币合约地址 (CA)..."
                  value={ca}
                  onChange={handleCaChange}
                  className={`flex-1 bg-transparent border-0 text-foreground placeholder:text-muted-foreground focus:ring-0 ${validationError ? 'text-red-400' : ''}`}
                />
                <Button
                  type="submit"
                  disabled={isLoading || !!validationError || !ca?.trim()}
                  className="gap-2 bg-accent hover:bg-accent/90 text-accent-foreground disabled:opacity-50"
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
              {/* 验证错误提示 */}
              {validationError && (
                <div className="text-red-400 text-sm text-left px-2">
                  ❌ {validationError}
                </div>
              )}
            </div>
          </motion.form>

          {/* 热门代币卡片 - 只在数据加载完成后显示 */}
          {!isLoadingHotTokens && hotTokensData && hotTokensData.length > 0 && (
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-center mb-4">
                🔥 热门代币
              </h3>
              {/* 暂时隐藏“换一换”按钮 */}
              {/* <div className="flex items-center justify-center gap-3 mb-4">
                <h3 className="text-lg font-semibold">
                  🔥 热门代币
                </h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRefreshHotTokens}
                  disabled={isLoadingHotTokens}
                  className="text-xs"
                >
                  {isLoadingHotTokens ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin mr-1" />
                      加载中...
                    </>
                  ) : (
                    <>
                      🔄 换一换
                    </>
                  )}
                </Button>
              </div> */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-4xl mx-auto">
                {hotTokensData.map((token) => (
                  <TokenCard
                    key={token.contractAddress}
                    token={token}
                    onClick={() => {
                      setCa(token.contractAddress); // 更新输入框
                      setSearchAddress(token.contractAddress); // 触发查询
                      setDialogOpen(true); // 强制打开弹窗
                    }}
                  />
                ))}
              </div>
            </div>
          )}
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


      </div>

      {/* 报告弹窗 */}
      {reportData && (
        <ReportDialogV2
          open={dialogOpen}
          onClose={() => {
            setDialogOpen(false);
            setSearchAddress(null); // 清空查询地址，确保下次点击能重新触发查询
          }}
          data={reportData}
        />
      )}
      
      {/* 登录弹窗 */}
      <LoginDialog
        open={loginDialogOpen}
        onOpenChange={setLoginDialogOpen}
      />
    </div>
    
    {/* 页脚 */}
    <Footer />
    </>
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
  // 只在token.priceData中没有priceHistory时才查询
  const { data: priceHistoryData } = trpc.history.getTokenPriceHistory.useQuery(
    { contractAddress: token.contractAddress },
    { 
      staleTime: 5 * 60 * 1000, 
      enabled: !!token.contractAddress && !token.priceData?.priceHistory // 只在没有缓存时查询
    }
  );

  // 优先使用token.priceData中的priceHistory，如果没有再使用API查询的
  const prices = token.priceData?.priceHistory || priceHistoryData?.prices;
  const currentPrice = token.priceData?.currentPrice;
  const priceChange24h = token.priceData?.priceChange24h;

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
      {prices && prices.length > 0 ? (
        <div>
          <MiniPriceChart prices={prices} height={50} />
          {/* 价格信息 */}
          <div className="flex items-center justify-between mt-1">
            <div className="text-[10px] text-muted-foreground">
              ${currentPrice ? parseFloat(currentPrice).toFixed(6) : '-'}
            </div>
            {priceChange24h && (
              <div className={`text-[10px] font-semibold ${
                parseFloat(priceChange24h) >= 0 ? 'text-green-400' : 'text-red-400'
              }`}>
                {parseFloat(priceChange24h) >= 0 ? '+' : ''}
                {parseFloat(priceChange24h).toFixed(2)}%
              </div>
            )}
          </div>
        </div>
      ) : currentPrice ? (
        // 有价格但没有历史数据，只显示价格
        <div className="h-[50px] flex flex-col items-center justify-center">
          <div className="text-xs text-muted-foreground">
            ${parseFloat(currentPrice).toFixed(6)}
          </div>
          {priceChange24h && (
            <div className={`text-[10px] font-semibold ${
              parseFloat(priceChange24h) >= 0 ? 'text-green-400' : 'text-red-400'
            }`}>
              {parseFloat(priceChange24h) >= 0 ? '+' : ''}
              {parseFloat(priceChange24h).toFixed(2)}%
            </div>
          )}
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
