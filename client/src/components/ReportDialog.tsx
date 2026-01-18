import { useRef, useState } from "react";
import { X, Download, Share2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import DivinationCard from "./DivinationCard";
import HexagramDisplay from "./HexagramDisplay";
import TarotCardDisplay from "./TarotCardDisplay";
import ScoreGauge from "./ScoreGauge";
import { toPng } from "html-to-image";
import { toast } from "sonner";

interface ReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: any;
}

export function ReportDialog({ open, onOpenChange, data }: ReportDialogProps) {
  const reportRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  const handleExportImage = async () => {
    if (!reportRef.current || isExporting) return;

    setIsExporting(true);
    try {
      const dataUrl = await toPng(reportRef.current, {
        quality: 1,
        pixelRatio: 2,
        backgroundColor: "#0a0a0a",
        filter: (node) => {
          // 过滤掉可能导致问题的样式元素
          if (node instanceof HTMLStyleElement) {
            const content = node.textContent || "";
            if (content.includes("oklab") || content.includes("oklch")) {
              return false;
            }
          }
          return true;
        },
      });

      const link = document.createElement("a");
      link.download = `LuckyScan-${data.token_info.symbol}-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
      toast.success("长图已保存");
    } catch (error) {
      console.error("导出失败:", error);
      toast.error("导出失败，请重试");
    } finally {
      setIsExporting(false);
    }
  };

  const handleShare = async () => {
    if (!reportRef.current || isExporting) return;

    setIsExporting(true);
    try {
      const blob = await toPng(reportRef.current, {
        quality: 1,
        pixelRatio: 2,
        backgroundColor: "#0a0a0a",
      }).then((dataUrl) => {
        return fetch(dataUrl).then((res) => res.blob());
      });

      const file = new File([blob], `LuckyScan-${data.token_info.symbol}.png`, {
        type: "image/png",
      });

      if (navigator.share && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `${data.token_info.symbol} 占卜分析报告`,
          text: `查看 ${data.token_info.symbol} 的玄学分析报告`,
        });
        toast.success("分享成功");
      } else {
        // 降级方案：复制到剪贴板
        await navigator.clipboard.write([
          new ClipboardItem({
            "image/png": blob,
          }),
        ]);
        toast.success("图片已复制到剪贴板");
      }
    } catch (error) {
      console.error("分享失败:", error);
      toast.error("分享失败，请重试");
    } finally {
      setIsExporting(false);
    }
  };

  if (!data) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] md:max-w-[500px] max-h-[90vh] p-0 bg-[#0a0a0a] border-border/50 overflow-hidden">
        <DialogHeader className="sr-only">
          <DialogTitle>占卜分析报告</DialogTitle>
        </DialogHeader>

        {/* 固定顶部操作栏 */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-3 bg-[#0a0a0a]/95 backdrop-blur-sm border-b border-border/50">
          <div>
            <h2 className="text-lg font-bold glow-text">
              {data.token_info.symbol}
            </h2>
            <p className="text-xs text-muted-foreground">
              {data.token_info.name}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleShare}
              disabled={isExporting}
              className="gap-2"
            >
              {isExporting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleExportImage}
              disabled={isExporting}
              className="gap-2"
            >
              {isExporting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* 可滚动内容区 */}
        <div className="overflow-y-auto max-h-[calc(90vh-80px)] scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent">
          <div ref={reportRef} className="px-4 py-4 space-y-4">
            {/* 代币信息卡 */}
            <div className="card-glow rounded-lg p-4 backdrop-blur-sm grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-muted-foreground mb-1">当前价格</p>
                <p className="text-lg font-bold text-accent">
                  ${data.token_info.price.toFixed(8)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">24h 涨幅</p>
                <p
                  className={`text-lg font-bold ${
                    data.token_info.price_change_24h >= 0
                      ? "text-green-400"
                      : "text-red-500"
                  }`}
                >
                  {data.token_info.price_change_24h >= 0 ? "+" : ""}
                  {data.token_info.price_change_24h.toFixed(2)}%
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">市值</p>
                <p className="text-sm font-semibold">
                  ${(data.token_info.market_cap / 1000000).toFixed(2)}M
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">流动性</p>
                <p className="text-sm font-semibold">
                  ${(data.token_info.liquidity / 1000).toFixed(2)}K
                </p>
              </div>
            </div>

            {/* 六爱排盘 */}
            <DivinationCard title="六爱排盘" icon="☯">
              <div className="space-y-3">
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

            {/* 梅花易数 */}
            <DivinationCard title="梅花易数" icon="🌸">
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-muted-foreground">本卦：</span>
                    <span className="font-semibold text-accent">
                      {data.meihua.bengua.name}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">体用关系：</span>
                    <span className="font-semibold">
                      体 {data.meihua.relationship.ti_element}（
                      {data.meihua.relationship.ti_gua}）
                    </span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {data.meihua.interpretation}
                </p>
              </div>
            </DivinationCard>

            {/* 塔罗牌 */}
            <DivinationCard title="塔罗牌解读" icon="🔮">
              <TarotCardDisplay cards={data.tarot} />
            </DivinationCard>

            {/* 占星骰子 */}
            <DivinationCard title="占星骰子" icon="🎲">
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 bg-muted/30 rounded">
                    <div className="text-xs text-muted-foreground mb-1">
                      行星
                    </div>
                    <div className="font-bold text-accent">
                      {data.dice.planet.name_cn}
                    </div>
                  </div>
                  <div className="p-2 bg-muted/30 rounded">
                    <div className="text-xs text-muted-foreground mb-1">
                      星座
                    </div>
                    <div className="font-bold text-accent">
                      {data.dice.zodiac.name_cn}
                    </div>
                  </div>
                  <div className="p-2 bg-muted/30 rounded">
                    <div className="text-xs text-muted-foreground mb-1">
                      宫位
                    </div>
                    <div className="font-bold text-accent">
                      {data.dice.house.name_cn}
                    </div>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {data.dice.interpretation}
                </p>
              </div>
            </DivinationCard>

            {/* 综合评分 */}
            <div className="card-glow rounded-lg p-4 backdrop-blur-sm">
              <h3 className="text-lg font-bold mb-4 text-center glow-text">
                综合评分
              </h3>
              
              {/* 简化的评分显示 */}
              <div className="text-center mb-6">
                <div className="text-6xl font-bold glow-text mb-2">
                  {data.scores.total_score}
                </div>
                <div className="text-sm text-muted-foreground mb-4">/100</div>
                <div className="text-2xl font-bold text-accent">
                  {data.scores.level}
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm">六爱</span>
                  <span className="text-sm font-semibold">
                    {data.scores.individual_scores.liuyao.score} ({data.scores.individual_scores.liuyao.level})
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">梅花</span>
                  <span className="text-sm font-semibold">
                    {data.scores.individual_scores.meihua.score} ({data.scores.individual_scores.meihua.level})
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">塔罗</span>
                  <span className="text-sm font-semibold">
                    {data.scores.individual_scores.tarot.score} ({data.scores.individual_scores.tarot.level})
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">骰子</span>
                  <span className="text-sm font-semibold">
                    {data.scores.individual_scores.dice.score} ({data.scores.individual_scores.dice.level})
                  </span>
                </div>
              </div>
            </div>

            {/* 免责声明 */}
            <div className="text-center py-4 border-t border-border/30">
              <p className="text-xs text-muted-foreground">
                ⚠️ 免责声明
              </p>
              <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                本报告的占卜结果仅供参考，不构成任何投资建议。
                占卜分析基于传统方法和算法，不代表真实的市场走势。
                使用本平台进行的任何投资决策所产生的后果，用户需自行承担。
              </p>
              <div className="mt-4">
                <span className="text-accent font-semibold text-sm tracking-wide">
                  LuckyScan
                </span>
                <p className="text-xs text-muted-foreground mt-1">
                  分数仅供参考，不构成投资建议
                </p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
