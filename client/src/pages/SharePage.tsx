import { useEffect, useState } from "react";
import { useParams, Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Loader2, Share2, Home, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import DivinationCard from "@/components/DivinationCard";
import HexagramDisplay from "@/components/HexagramDisplay";
import TarotCardDisplay from "@/components/TarotCardDisplay";
import ScoreGauge from "@/components/ScoreGauge";

export default function SharePage() {
  const params = useParams<{ contractAddress: string }>();
  const contractAddress = params.contractAddress || "";

  const { data, isLoading, error } = trpc.divination.getByAddress.useQuery(
    { contractAddress },
    { enabled: !!contractAddress }
  );

  const [isSharing, setIsSharing] = useState(false);

  useEffect(() => {
    if (data) {
      // 设置页面标题和meta标签
      document.title = `${data.token_info.symbol} 占卜报告 - LuckyScan`;
      
      // 设置Open Graph标签（用于社交媒体分享预览）
      const metaTags = [
        { property: "og:title", content: `${data.token_info.symbol} 占卜报告` },
        { property: "og:description", content: `综合评分：${data.scores.final_score}分 (${data.scores.rating}) | 六爻、梅花、塔罗、占星骰子` },
        { property: "og:url", content: window.location.href },
        { name: "description", content: `查看 ${data.token_info.name} 的占卜分析结果` },
      ];

      metaTags.forEach(({ property, name, content }) => {
        const existing = property 
          ? document.querySelector(`meta[property="${property}"]`)
          : document.querySelector(`meta[name="${name}"]`);
        
        if (existing) {
          existing.setAttribute("content", content);
        } else {
          const meta = document.createElement("meta");
          if (property) meta.setAttribute("property", property);
          if (name) meta.setAttribute("name", name);
          meta.setAttribute("content", content);
          document.head.appendChild(meta);
        }
      });
    }
  }, [data]);

  const handleShare = async () => {
    setIsSharing(true);
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("分享链接已复制！");
    } catch (error) {
      console.error("复制失败:", error);
      toast.error("复制失败，请重试");
    } finally {
      setIsSharing(false);
    }
  };

  const handleTwitterShare = () => {
    const text = `我在 LuckyScan 查看了 ${data?.token_info.symbol} 的占卜报告！综合评分：${data?.scores.final_score}分 (${data?.scores.rating})`;
    const url = window.location.href;
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
      "_blank"
    );
  };

  const handleTelegramShare = () => {
    const text = `${data?.token_info.symbol} 占卜报告 - LuckyScan`;
    const url = window.location.href;
    window.open(
      `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
      "_blank"
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4 text-accent" />
          <p className="text-muted-foreground">加载占卜报告中...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <h1 className="text-2xl font-bold mb-4">未找到占卜报告</h1>
          <p className="text-muted-foreground mb-6">
            {error?.message || "该代币尚未进行占卜分析"}
          </p>
          <Link href="/">
            <Button className="gap-2">
              <Home className="w-4 h-4" />
              返回首页
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background bg-grid">
      {/* 背景装饰 */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-secondary/10 rounded-full blur-3xl" />
      </div>

      {/* 导航栏 */}
      <nav className="relative z-10 border-b border-border/50 backdrop-blur-sm">
        <div className="container py-4 flex items-center justify-between">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
              <div className="text-2xl font-bold glow-text">✨ LuckyScan</div>
            </div>
          </Link>
          <Link href="/">
            <Button variant="outline" className="gap-2">
              <Search className="w-4 h-4" />
              查询我的代币
            </Button>
          </Link>
        </div>
      </nav>

      {/* 主内容 */}
      <div className="relative z-10 container py-8 max-w-2xl">
        {/* 代币信息卡片 */}
        <div className="card-glow rounded-lg p-6 mb-6 backdrop-blur-sm">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold glow-text mb-2">
                {data.token_info.symbol}
              </h1>
              <p className="text-muted-foreground">{data.token_info.name}</p>
              <p className="text-xs text-muted-foreground mt-1">
                查询时间：{data.timeAgo} · 已被查询 {data.queryCount} 次
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleShare}
                disabled={isSharing}
                className="gap-2"
              >
                {isSharing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Share2 className="w-4 h-4" />
                )}
                分享
              </Button>
            </div>
          </div>

          {/* 价格信息 */}
          {data.priceData && (
            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border/50">
              <div>
                <p className="text-xs text-muted-foreground">当前价格</p>
                <p className="text-lg font-bold">
                  ${parseFloat(data.priceData.currentPrice || "0").toFixed(6)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">24h涨跌</p>
                <p
                  className={`text-lg font-bold ${
                    parseFloat(data.priceData.priceChange24h || "0") >= 0
                      ? "text-green-400"
                      : "text-red-400"
                  }`}
                >
                  {parseFloat(data.priceData.priceChange24h || "0").toFixed(2)}%
                </p>
              </div>
            </div>
          )}
        </div>

        {/* 综合评分 */}
        <div className="card-glow rounded-lg p-6 mb-6 backdrop-blur-sm">
          <h2 className="text-xl font-bold mb-4 glow-text">综合评分</h2>
          <ScoreGauge
            score={data.scores.final_score}
            rating={data.scores.rating}
          />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-green-400">
                {data.scores.individual_scores.liuyao.score}
              </p>
              <p className="text-xs text-muted-foreground">六爻</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-yellow-400">
                {data.scores.individual_scores.meihua.score}
              </p>
              <p className="text-xs text-muted-foreground">梅花</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-purple-400">
                {data.scores.individual_scores.tarot.score}
              </p>
              <p className="text-xs text-muted-foreground">塔罗</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-cyan-400">
                {data.scores.individual_scores.dice.score}
              </p>
              <p className="text-xs text-muted-foreground">骰子</p>
            </div>
          </div>
        </div>

        {/* 占卜结果 */}
        <div className="space-y-6">
          {/* 六爱排盘 */}
          {data.liuyao && (
            <DivinationCard title="六爱排盘" icon="☯️">
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-semibold mb-2 text-accent">
                    {data.liuyao.bengua.name} ({data.liuyao.bengua.gong}宫)
                  </h4>
                  <HexagramDisplay
                    name={data.liuyao.bengua.name}
                    lines={data.liuyao.bengua.lines}
                  />
                </div>
                {data.liuyao.biangua && (
                  <div>
                    <h4 className="text-sm font-semibold mb-2 text-accent">
                      {data.liuyao.biangua.name} ({data.liuyao.biangua.gong}宫)
                    </h4>
                    <HexagramDisplay
                      name={data.liuyao.biangua.name}
                      lines={data.liuyao.biangua.lines}
                    />
                  </div>
                )}
              </div>
            </DivinationCard>
          )}

          {/* 梅花易数 */}
          {data.meihua && (
            <DivinationCard title="梅花易数" icon="🌸">
              <div className="space-y-4">
                <div className="grid grid-cols-5 gap-2 text-center">
                  {[
                    { label: "本卦", value: data.meihua.bengua },
                    { label: "互卦", value: data.meihua.hugua },
                    { label: "变卦", value: data.meihua.biangua },
                    { label: "错卦", value: data.meihua.cuogua },
                    { label: "综卦", value: data.meihua.zonggua },
                  ].map((item) => (
                    <div key={item.label}>
                      <p className="text-xs text-muted-foreground mb-1">
                        {item.label}
                      </p>
                      <p className="text-2xl">{item.value}</p>
                    </div>
                  ))}
                </div>
                <div className="pt-4 border-t border-border/50">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">体用关系：</span>
                    <span className="font-medium">{data.meihua.relationship}</span>
                  </div>
                </div>
              </div>
            </DivinationCard>
          )}

          {/* 塔罗牌 */}
          {data.tarot && (
            <DivinationCard title="塔罗牌" icon="🔮">
              <TarotCardDisplay cards={data.tarot.cards} />
            </DivinationCard>
          )}

          {/* 占星骰子 */}
          {data.dice && (
            <DivinationCard title="占星骰子" icon="🎲">
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground mb-2">行星</p>
                    <p className="text-xl font-bold">{data.dice.planet.name_cn}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {data.dice.planet.name_en}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground mb-2">星座</p>
                    <p className="text-xl font-bold">{data.dice.zodiac.name_cn}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {data.dice.zodiac.name_en}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground mb-2">宫位</p>
                    <p className="text-xl font-bold">{data.dice.house.name_cn}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {data.dice.house.name_en}
                    </p>
                  </div>
                </div>
                <div className="pt-4 border-t border-border/50">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {data.dice.interpretation}
                  </p>
                </div>
              </div>
            </DivinationCard>
          )}
        </div>

        {/* 分享按钮组 */}
        <div className="card-glow rounded-lg p-6 mt-6 backdrop-blur-sm">
          <h3 className="text-lg font-bold mb-4">分享到社交媒体</h3>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              onClick={handleTwitterShare}
              className="gap-2 flex-1 min-w-[120px]"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
              Twitter
            </Button>
            <Button
              variant="outline"
              onClick={handleTelegramShare}
              className="gap-2 flex-1 min-w-[120px]"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z" />
              </svg>
              Telegram
            </Button>
            <Button
              variant="outline"
              onClick={handleShare}
              disabled={isSharing}
              className="gap-2 flex-1 min-w-[120px]"
            >
              {isSharing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
              复制链接
            </Button>
          </div>
        </div>

        {/* 免责声明 */}
        <div className="card-glow rounded-lg p-6 mt-6 backdrop-blur-sm text-sm text-muted-foreground">
          <p className="font-bold mb-2">⚠️ 免责声明</p>
          <p className="leading-relaxed">
            本报告的占卜结果仅供参考，不构成任何投资建议。
            占卜分析基于传统方法和算法，不代表真实的市场走势。
            使用本平台进行的任何投资决策所产生的后果，用户需自行承担。
          </p>
        </div>

        {/* 页脚 */}
        <div className="text-center py-8">
          <p className="text-xs text-muted-foreground">
            © 2024 LuckyScan · Powered by Manus AI
          </p>
        </div>
      </div>
    </div>
  );
}
