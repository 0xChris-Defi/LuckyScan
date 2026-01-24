import { trpc } from "@/lib/trpc";
import { Link } from "wouter";
import { Twitter, Send, Github, Youtube, BookOpen, MessageCircle } from "lucide-react";

/**
 * 网站页脚组件
 * 展示版权信息、备案号、友情链接和社交媒体链接
 */
export default function Footer() {
  const { data: siteConfig } = trpc.site.getSiteConfig.useQuery();
  const { data: friendLinks } = trpc.footer.getFriendLinks.useQuery();

  // 获取社交媒体图标
  const getSocialIcon = (url: string) => {
    const lowerUrl = url.toLowerCase();
    if (lowerUrl.includes("twitter.com") || lowerUrl.includes("x.com")) {
      return <Twitter className="w-5 h-5" />;
    }
    if (lowerUrl.includes("t.me") || lowerUrl.includes("telegram")) {
      return <Send className="w-5 h-5" />;
    }
    if (lowerUrl.includes("github.com")) {
      return <Github className="w-5 h-5" />;
    }
    if (lowerUrl.includes("youtube.com")) {
      return <Youtube className="w-5 h-5" />;
    }
    if (lowerUrl.includes("medium.com")) {
      return <BookOpen className="w-5 h-5" />;
    }
    if (lowerUrl.includes("discord")) {
      return <MessageCircle className="w-5 h-5" />;
    }
    return null;
  };

  // 收集所有社交媒体链接
  const socialLinks = [
    { url: siteConfig?.["site.social_twitter"], label: "Twitter" },
    { url: siteConfig?.["site.social_telegram"], label: "Telegram" },
    { url: siteConfig?.["site.social_discord"], label: "Discord" },
    { url: siteConfig?.["site.social_github"], label: "GitHub" },
    { url: siteConfig?.["site.social_medium"], label: "Medium" },
    { url: siteConfig?.["site.social_youtube"], label: "YouTube" },
  ].filter((link) => link.url);

  return (
    <footer className="border-t border-border/50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* 网站信息 */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              {siteConfig?.["site.logo"] && (
                <img
                  src={siteConfig["site.logo"]}
                  alt="Logo"
                  className="w-8 h-8 object-contain"
                />
              )}
              <h3 className="text-lg font-bold">
                {siteConfig?.["site.title"] || "LuckyScan"}
              </h3>
            </div>
            <p className="text-sm text-muted-foreground">
              {siteConfig?.["site.description"] ||
                "结合六爻、梅花、塔罗、骰子等传统占卜方法与现代数据分析"}
            </p>
          </div>

          {/* 友情链接 */}
          {friendLinks && friendLinks.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">友情链接</h3>
              <div className="grid grid-cols-2 gap-2">
                {friendLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.url || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                    title={link.description || link.name}
                  >
                    {link.name}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* 联系方式和社交媒体 */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">关注我们</h3>
            <div className="flex flex-wrap gap-3">
              {socialLinks.map((link, index) => (
                <a
                  key={index}
                  href={link.url || "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-lg border border-border hover:border-primary hover:text-primary transition-colors"
                  title={link.label}
                >
                  {getSocialIcon(link.url || "")}
                </a>
              ))}
            </div>
            {siteConfig?.["site.contact_email"] && (
              <div className="text-sm text-muted-foreground">
                联系邮箱：
                <a
                  href={`mailto:${siteConfig["site.contact_email"]}`}
                  className="hover:text-primary transition-colors"
                >
                  {siteConfig["site.contact_email"]}
                </a>
              </div>
            )}
          </div>
        </div>

        {/* 底部信息 */}
        <div className="mt-8 pt-8 border-t border-border/50 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex flex-wrap items-center gap-4">
            <span>
              {siteConfig?.["site.footer_copyright"] ||
                `© ${new Date().getFullYear()} LuckyScan. All rights reserved.`}
            </span>
            {siteConfig?.["site.footer_beian"] && (
              <>
                <span className="hidden md:inline">·</span>
                {siteConfig["site.footer_beian_url"] ? (
                  <a
                    href={siteConfig["site.footer_beian_url"]}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-primary transition-colors"
                  >
                    {siteConfig["site.footer_beian"]}
                  </a>
                ) : (
                  <span>{siteConfig["site.footer_beian"]}</span>
                )}
              </>
            )}
          </div>
          <div className="text-xs">
            Powered by{" "}
            <a
              href="https://manus.im"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary transition-colors"
            >
              Manus AI
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
