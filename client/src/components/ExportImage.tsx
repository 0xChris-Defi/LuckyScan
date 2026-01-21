import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Download, Share2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { toPng } from "html-to-image";

interface ExportImageProps {
  targetRef?: React.RefObject<HTMLElement | null>;
  filename?: string;
  data?: any;
}

export default function ExportImage({ targetRef, filename = "LuckyScan-report", data }: ExportImageProps) {
  const [isExporting, setIsExporting] = useState(false);

  const captureImage = async (): Promise<string | null> => {
    console.log("[ExportImage] 开始DOM快照截图（克隆节点方案）");
    if (!targetRef?.current) {
      toast.error("无法导出图片，请稍后重试");
      return null;
    }

    let clone: HTMLElement | null = null;
    
    try {
      // 步骤1：克隆目标DOM节点
      clone = targetRef.current.cloneNode(true) as HTMLElement;
      
      // 步骤2：清除偏移样式
      Object.assign(clone.style, {
        position: 'fixed',
        top: '0',
        left: '0',
        transform: 'none',
        margin: '0',
        padding: '0',
        zIndex: '-9999',
        opacity: '0',
        pointerEvents: 'none',
      });
      
      // 步骤3：挂载到body
      document.body.appendChild(clone);
      
      // 等待渲染
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // 步骤4：获取尺寸
      const width = clone.scrollWidth;
      const height = clone.scrollHeight;
      
      // 步骤5：截图
      const dataUrl = await toPng(clone, {
        cacheBust: true,
        pixelRatio: 3,
        backgroundColor: "#0a0a0a",
        quality: 1.0,
        width,
        height,
        style: {
          transform: 'scale(1)',
          transformOrigin: 'top left',
        },
      });
      
      console.log("[ExportImage] DOM快照截图生成成功");
      return dataUrl;
    } catch (error) {
      console.error("[ExportImage] 生成截图失败:", error);
      throw error;
    } finally {
      // 步骤6：清理克隆节点
      if (clone && clone.parentNode) {
        document.body.removeChild(clone);
      }
    }
  };

  const handleExportImage = async () => {
    setIsExporting(true);
    toast.info("正在生成长图，请稍候...");

    try {
      const imageUrl = await captureImage();
      if (!imageUrl) return;

      // 下载图片
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement("a");
      link.download = `${filename}-${Date.now()}.png`;
      link.href = url;
      link.click();
      
      URL.revokeObjectURL(url);
      toast.success("长图已生成并下载！");
    } catch (error) {
      console.error("导出图片失败:", error);
      toast.error("导出失败，请重试");
    } finally {
      setIsExporting(false);
    }
  };

  const handleShare = async () => {
    setIsExporting(true);
    toast.info("正在生成分享图片...");

    try {
      const imageUrl = await captureImage();
      if (!imageUrl) return;

      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const file = new File([blob], `${filename}.png`, { type: "image/png" });

      if (navigator.share && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: "LuckyScan 占卜分析报告",
          text: "查看我的加密货币玄学分析报告",
          files: [file],
        });
        toast.success("分享成功！");
      } else {
        if (navigator.clipboard && window.ClipboardItem) {
          await navigator.clipboard.write([
            new ClipboardItem({ "image/png": blob }),
          ]);
          toast.success("图片已复制到剪贴板！");
        } else {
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
    <div className="flex gap-2">
      <Button
        variant="outline"
        size="sm"
        className="gap-2"
        onClick={handleShare}
        disabled={isExporting}
      >
        {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Share2 className="w-4 h-4" />}
        分享
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="gap-2"
        onClick={handleExportImage}
        disabled={isExporting}
      >
        {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
        下载长图
      </Button>
    </div>
  );
}
