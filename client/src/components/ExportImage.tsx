import { useState, useRef } from "react";
import { createPortal } from "react-dom";
import { toPng } from "html-to-image";
import { Button } from "@/components/ui/button";
import { Download, Share2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import ShareableReport from "./ShareableReport";

interface ExportImageProps {
  targetRef?: React.RefObject<HTMLElement | null>;
  filename?: string;
  data?: any; // 报告数据，用于生成专门的分享布局
}

export default function ExportImage({ targetRef, filename = "LuckyScan-report", data }: ExportImageProps) {
  const [isExporting, setIsExporting] = useState(false);
  const shareableRef = useRef<HTMLDivElement>(null);

  const handleExportImage = async () => {
    // 优先使用专门的分享布局
    const elementToExport = data && shareableRef.current ? shareableRef.current : targetRef?.current;
    
    if (!elementToExport) {
      toast.error("无法导出图片，请稍后重试");
      return;
    }

    setIsExporting(true);
    toast.info("正在生成长图，请稍候...");

    try {
      // 使用 html-to-image 将 DOM 转换为图片
      const dataUrl = await toPng(elementToExport, {
        quality: 1,
        pixelRatio: 2, // 提高分辨率
        backgroundColor: "#0a0a0a", // 设置背景色
        cacheBust: true,
        style: {
          transform: "scale(1)",
          transformOrigin: "top left",
        },
      });

      // 创建下载链接
      const link = document.createElement("a");
      link.download = `${filename}-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();

      toast.success("长图已生成并下载！");
    } catch (error) {
      console.error("导出图片失败:", error);
      toast.error("导出失败，请重试");
    } finally {
      setIsExporting(false);
    }
  };

  const handleShare = async () => {
    const elementToExport = data && shareableRef.current ? shareableRef.current : targetRef?.current;
    
    if (!elementToExport) {
      toast.error("无法分享，请稍后重试");
      return;
    }

    setIsExporting(true);
    toast.info("正在生成分享图片...");

    try {
      const dataUrl = await toPng(elementToExport, {
        quality: 1,
        pixelRatio: 2,
        backgroundColor: "#0a0a0a",
        cacheBust: true,
      });

      // 将 dataUrl 转换为 Blob
      const response = await fetch(dataUrl);
      const blob = await response.blob();
      const file = new File([blob], `${filename}.png`, { type: "image/png" });

      // 使用 Web Share API（如果支持）
      if (navigator.share && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: "LuckyScan 占卜分析报告",
          text: "查看我的加密货币玄学分析报告",
          files: [file],
        });
        toast.success("分享成功！");
      } else {
        // 降级方案：复制图片到剪贴板
        if (navigator.clipboard && window.ClipboardItem) {
          await navigator.clipboard.write([
            new ClipboardItem({
              "image/png": blob,
            }),
          ]);
          toast.success("图片已复制到剪贴板！");
        } else {
          // 如果都不支持，直接下载
          handleExportImage();
        }
      }
    } catch (error) {
      console.error("分享失败:", error);
      toast.error("分享失败，已改为下载");
      handleExportImage();
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <>
      {/* 隐藏的分享布局 */}
      {data && createPortal(
        <div style={{ position: "absolute", left: "-9999px", top: 0 }}>
          <div ref={shareableRef}>
            <ShareableReport data={data} />
          </div>
        </div>,
        document.body
      )}
      
      <div className="flex gap-2">
      <Button
        variant="outline"
        size="sm"
        className="gap-2"
        onClick={handleShare}
        disabled={isExporting}
      >
        {isExporting ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Share2 className="w-4 h-4" />
        )}
        分享
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="gap-2"
        onClick={handleExportImage}
        disabled={isExporting}
      >
        {isExporting ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Download className="w-4 h-4" />
        )}
        下载长图
      </Button>
    </div>
    </>
  );
}
