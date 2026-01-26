import { useParams, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Loader2, ArrowLeft, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReportContent } from "@/components/ReportContent";
import { useState } from "react";
import { toast } from "sonner";

export default function Report() {
  const { ca } = useParams<{ ca: string }>();
  const [, setLocation] = useLocation();
  const [isSharing, setIsSharing] = useState(false);

  // 获取占卜报告
  const { data, isLoading, error } = trpc.divination.generateReport.useQuery(
    { contractAddress: ca || "" },
    { enabled: !!ca }
  );

  const handleShare = async () => {
    if (!data) return;

    setIsSharing(true);
    try {
      const shareUrl = `${window.location.origin}/report/${ca}`;
      const shareText = `${data.token_info.symbol} 占卜分析报告 - LuckyScan`;

      if (navigator.share) {
        await navigator.share({
          title: shareText,
          text: `查看 ${data.token_info.symbol} 的占卜分析报告`,
          url: shareUrl,
        });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("链接已复制到剪贴板");
      }
    } catch (error) {
      console.error("分享失败:", error);
    } finally {
      setIsSharing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-cyan-400 animate-spin mx-auto mb-4" />
          <p className="text-white/60">正在分析中...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-4">❌</div>
          <h2 className="text-xl font-bold text-white mb-2">分析失败</h2>
          <p className="text-white/60 mb-6">
            {error?.message || "无法获取占卜报告，请稍后重试"}
          </p>
          <Button
            onClick={() => setLocation("/")}
            variant="outline"
            className="gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            返回首页
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-4">
      {/* 顶部操作栏 */}
      <div className="max-w-[600px] mx-auto px-4 mb-4 flex items-center justify-between">
        <Button
          onClick={() => setLocation("/")}
          variant="ghost"
          size="sm"
          className="gap-2 text-white/60 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          返回
        </Button>
        <Button
          onClick={handleShare}
          disabled={isSharing}
          variant="ghost"
          size="sm"
          className="gap-2 text-white/60 hover:text-white"
        >
          <Share2 className="w-4 h-4" />
          分享
        </Button>
      </div>

      {/* 报告内容 */}
      <div className="max-w-[600px] mx-auto px-4">
        <ReportContent data={data} />
      </div>
    </div>
  );
}
