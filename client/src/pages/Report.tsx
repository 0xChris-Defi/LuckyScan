import { useParams, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Loader2, ArrowLeft, Share2, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReportContent } from "@/components/ReportContent";
import { useState, useRef, useEffect } from "react";
import { toast } from "sonner";
import { validateContractAddress, getValidationErrorMessage } from "@shared/addressValidator";
import { toPng } from "html-to-image";

export default function Report() {
  const { ca } = useParams<{ ca: string }>();
  const [, setLocation] = useLocation();
  const [isSharing, setIsSharing] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [validationError, setValidationError] = useState<string>("");
  const reportRef = useRef<HTMLDivElement>(null);

  // 监听 CA 参数变化，进行地址验证
  useEffect(() => {
    if (ca) {
      const validationResult = validateContractAddress(ca);
      if (!validationResult.isValid) {
        setValidationError(getValidationErrorMessage(validationResult));
      } else {
        setValidationError("");
      }
    } else {
      setValidationError("请提供有效的合约地址");
    }
  }, [ca]);

  // 获取占卜报告，优化配置确保 CA 变化时重新查询
  const { data, isLoading, error } = trpc.divination.generateReport.useQuery(
    { contractAddress: ca || "" },
    { 
      enabled: !!ca && !validationError, // 只在 CA 有效且格式正确时查询
      refetchOnMount: true, // 组件挂载时重新查询
      refetchOnWindowFocus: false, // 窗口聚焦时不重新查询
      retry: 1, // 失败时只重试 1 次
    }
  );

  // 动态设置 OG meta 标签
  useEffect(() => {
    if (data && ca) {
      const ogImageUrl = `${window.location.origin}/api/og/${ca}`;
      const pageTitle = `${data.token_info.symbol} 占卜分析报告 - LuckyScan`;
      const finalScore = typeof data.final_score === 'number' && !isNaN(data.final_score) ? Math.round(data.final_score) : '未知';
      const pageDescription = `${data.token_info.symbol} (综合评分: ${finalScore}) - 结合六爱、塔罗、梅花易数等传统占卜方法的加密货币珄学分析。`;
      
      // 设置页面标题
      document.title = pageTitle;
      
      // 设置 OG meta 标签
      const setMetaTag = (property: string, content: string) => {
        let meta = document.querySelector(`meta[property="${property}"]`);
        if (!meta) {
          meta = document.createElement("meta");
          meta.setAttribute("property", property);
          document.head.appendChild(meta);
        }
        meta.setAttribute("content", content);
      };
      
      const setMetaName = (name: string, content: string) => {
        let meta = document.querySelector(`meta[name="${name}"]`);
        if (!meta) {
          meta = document.createElement("meta");
          meta.setAttribute("name", name);
          document.head.appendChild(meta);
        }
        meta.setAttribute("content", content);
      };
      
      // Open Graph
      setMetaTag("og:title", pageTitle);
      setMetaTag("og:description", pageDescription);
      setMetaTag("og:image", ogImageUrl);
      setMetaTag("og:url", window.location.href);
      setMetaTag("og:type", "article");
      
      // Twitter Card
      setMetaName("twitter:title", pageTitle);
      setMetaName("twitter:description", pageDescription);
      setMetaName("twitter:image", ogImageUrl);
      setMetaName("twitter:card", "summary_large_image");
      
      // 普通 description
      setMetaName("description", pageDescription);
    }
  }, [data, ca]);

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

  const handleScreenshot = async () => {
    if (!reportRef.current || !data) return;

    setIsCapturing(true);
    try {
      const element = reportRef.current;

      // 保存原始样式
      const originalStyle = {
        position: element.style.position,
        transform: element.style.transform,
        left: element.style.left,
        top: element.style.top,
        margin: element.style.margin,
        width: element.style.width,
      };

      // 临时调整样式，移除可能导致偏移的属性
      element.style.position = "static";
      element.style.transform = "none";
      element.style.left = "auto";
      element.style.top = "auto";
      element.style.margin = "0";
      element.style.width = "400px"; // 固定宽度

      // 等待样式生效
      await new Promise((resolve) => setTimeout(resolve, 100));

      // 截图（高清模式）
      const dataUrl = await toPng(element, {
        cacheBust: true,
        pixelRatio: 6, // 6倍分辨率（极致高清）
        backgroundColor: "#0a0a0a",
        quality: 1.0,
        width: 400,
        height: element.scrollHeight,
      });

      // 恢复原始样式
      element.style.position = originalStyle.position;
      element.style.transform = originalStyle.transform;
      element.style.left = originalStyle.left;
      element.style.top = originalStyle.top;
      element.style.margin = originalStyle.margin;
      element.style.width = originalStyle.width;

      // 下载图片
      const link = document.createElement("a");
      link.download = `LuckyScan-${data.token_info.symbol || "Unknown"}-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();

      toast.success("截图已保存");
    } catch (error) {
      console.error("截图失败:", error);
      toast.error("截图失败，请重试");

      // 确保恢复样式（即使出错）
      if (reportRef.current) {
        reportRef.current.style.position = "";
        reportRef.current.style.transform = "";
        reportRef.current.style.left = "";
        reportRef.current.style.top = "";
        reportRef.current.style.margin = "";
        reportRef.current.style.width = "";
      }
    } finally {
      setIsCapturing(false);
    }
  };

  // 地址格式错误
  if (validationError) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-4">⚠️</div>
          <h2 className="text-xl font-bold text-white mb-2">地址格式错误</h2>
          <p className="text-white/60 mb-2">{validationError}</p>
          <p className="text-white/40 text-sm mb-6">当前地址：{ca}</p>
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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-cyan-400 animate-spin mx-auto mb-4" />
          <p className="text-white/60">正在分析中...</p>
          <p className="text-white/40 text-sm mt-2">{ca?.slice(0, 8)}...{ca?.slice(-6)}</p>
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
        <div className="flex gap-2">
          <Button
            onClick={handleScreenshot}
            disabled={isCapturing}
            variant="ghost"
            size="sm"
            className="gap-2 text-white/60 hover:text-white"
          >
            {isCapturing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Camera className="w-4 h-4" />
            )}
            截图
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
      </div>

      {/* 报告内容 */}
      <div className="max-w-[600px] mx-auto px-4">
        <div ref={reportRef}>
          <ReportContent data={data} />
        </div>
      </div>
    </div>
  );
}
