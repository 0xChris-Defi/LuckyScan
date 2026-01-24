import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Save, Upload } from "lucide-react";
import { toast } from "sonner";

export default function SiteConfig() {
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // 表单状态
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [logo, setLogo] = useState("");
  const [favicon, setFavicon] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [socialTwitter, setSocialTwitter] = useState("");
  const [socialTelegram, setSocialTelegram] = useState("");

  // 获取当前配置
  const { data: config, isLoading, refetch } = trpc.site.getSiteConfig.useQuery();

  // 更新配置mutation
  const updateMutation = trpc.site.updateSiteConfig.useMutation({
    onSuccess: () => {
      toast.success("保存成功", {
        description: "网站配置已更新",
      });
      setSaving(false);
      refetch();
    },
    onError: (error) => {
      toast.error("保存失败", {
        description: error.message,
      });
      setSaving(false);
    },
  });

  // 加载配置到表单
  useEffect(() => {
    if (config) {
      setTitle(config.title || "");
      setDescription(config.description || "");
      setLogo(config.logo || "");
      setFavicon(config.favicon || "");
      setContactEmail(config.contactEmail || "");
      setSocialTwitter(config.socialTwitter || "");
      setSocialTelegram(config.socialTelegram || "");
    }
  }, [config]);

  // 保存配置
  const handleSave = () => {
    setSaving(true);
    updateMutation.mutate({
      configs: [
        { key: "site.title", value: title, type: "string" as const },
        { key: "site.description", value: description, type: "string" as const },
        { key: "site.logo", value: logo, type: "url" as const },
        { key: "site.favicon", value: favicon, type: "url" as const },
        { key: "site.contact_email", value: contactEmail, type: "string" as const },
        { key: "site.social_twitter", value: socialTwitter, type: "url" as const },
        { key: "site.social_telegram", value: socialTelegram, type: "url" as const },
      ],
    });
  };

  // 处理文件上传（暂时使用URL输入，后续可以集成S3上传）
  const handleFileUpload = async (type: "logo" | "favicon") => {
    setUploading(true);
    // TODO: 实现S3文件上传
    // 暂时使用URL输入
    toast.info("文件上传功能开发中", {
      description: "请先输入图片URL",
    });
    setUploading(false);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 基本信息 */}
      <Card>
        <CardHeader>
          <CardTitle>基本信息</CardTitle>
          <CardDescription>
            配置网站的标题、描述等基本信息
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">网站标题</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="LuckyScan - 加密货币玄学分析平台"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">网站描述</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="结合六爻、梅花、塔罗、骰子等传统占卜方法与现代数据分析..."
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      {/* Logo和Favicon */}
      <Card>
        <CardHeader>
          <CardTitle>Logo 和 Favicon</CardTitle>
          <CardDescription>
            配置网站的Logo和浏览器图标
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="logo">Logo URL</Label>
            <div className="flex gap-2">
              <Input
                id="logo"
                value={logo}
                onChange={(e) => setLogo(e.target.value)}
                placeholder="https://example.com/logo.png"
              />
              <Button
                variant="outline"
                onClick={() => handleFileUpload("logo")}
                disabled={uploading}
              >
                <Upload className="w-4 h-4 mr-2" />
                上传
              </Button>
            </div>
            {logo && (
              <div className="mt-2">
                <img
                  src={logo}
                  alt="Logo预览"
                  className="w-32 h-32 object-contain border border-border rounded"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect fill='%23ddd' width='100' height='100'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%23999'%3E加载失败%3C/text%3E%3C/svg%3E";
                  }}
                />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="favicon">Favicon URL</Label>
            <div className="flex gap-2">
              <Input
                id="favicon"
                value={favicon}
                onChange={(e) => setFavicon(e.target.value)}
                placeholder="https://example.com/favicon.ico"
              />
              <Button
                variant="outline"
                onClick={() => handleFileUpload("favicon")}
                disabled={uploading}
              >
                <Upload className="w-4 h-4 mr-2" />
                上传
              </Button>
            </div>
            {favicon && (
              <div className="mt-2">
                <img
                  src={favicon}
                  alt="Favicon预览"
                  className="w-8 h-8 object-contain border border-border rounded"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32'%3E%3Crect fill='%23ddd' width='32' height='32'/%3E%3C/svg%3E";
                  }}
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 联系方式 */}
      <Card>
        <CardHeader>
          <CardTitle>联系方式</CardTitle>
          <CardDescription>
            配置网站的联系邮箱和社交媒体链接
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="contactEmail">联系邮箱</Label>
            <Input
              id="contactEmail"
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="contact@luckyscan.com"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="socialTwitter">Twitter / X</Label>
            <Input
              id="socialTwitter"
              value={socialTwitter}
              onChange={(e) => setSocialTwitter(e.target.value)}
              placeholder="https://twitter.com/luckyscan"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="socialTelegram">Telegram</Label>
            <Input
              id="socialTelegram"
              value={socialTelegram}
              onChange={(e) => setSocialTelegram(e.target.value)}
              placeholder="https://t.me/luckyscan"
            />
          </div>
        </CardContent>
      </Card>

      {/* 保存按钮 */}
      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          onClick={() => refetch()}
          disabled={saving}
        >
          重置
        </Button>
        <Button
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              保存中...
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              保存配置
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
