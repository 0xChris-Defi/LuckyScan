import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import ImageUpload from "./ImageUpload";

export default function SiteConfig() {
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});


  // 表单状态
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [logo, setLogo] = useState("");
  const [favicon, setFavicon] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [socialTwitter, setSocialTwitter] = useState("");
  const [socialTelegram, setSocialTelegram] = useState("");
  const [socialDiscord, setSocialDiscord] = useState("");
  const [socialGithub, setSocialGithub] = useState("");
  const [socialMedium, setSocialMedium] = useState("");
  const [socialYoutube, setSocialYoutube] = useState("");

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
      setTitle(config["site.title"] || "");
      setDescription(config["site.description"] || "");
      setLogo(config["site.logo"] || "");
      setFavicon(config["site.favicon"] || "");
      setContactEmail(config["site.contact_email"] || "");
      setSocialTwitter(config["site.social_twitter"] || "");
      setSocialTelegram(config["site.social_telegram"] || "");
      setSocialDiscord(config["site.social_discord"] || "");
      setSocialGithub(config["site.social_github"] || "");
      setSocialMedium(config["site.social_medium"] || "");
      setSocialYoutube(config["site.social_youtube"] || "");
    }
  }, [config]);

  // 表单验证
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // 验证邮箱格式
    if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      newErrors.contactEmail = "邮箱格式不正确";
    }

    // 验证URL格式
    const urlFields = [
      { value: logo, name: "logo", label: "Logo URL" },
      { value: favicon, name: "favicon", label: "Favicon URL" },
      { value: socialTwitter, name: "socialTwitter", label: "Twitter URL" },
      { value: socialTelegram, name: "socialTelegram", label: "Telegram URL" },
      { value: socialDiscord, name: "socialDiscord", label: "Discord URL" },
      { value: socialGithub, name: "socialGithub", label: "GitHub URL" },
      { value: socialMedium, name: "socialMedium", label: "Medium URL" },
      { value: socialYoutube, name: "socialYoutube", label: "YouTube URL" },
    ];

    urlFields.forEach(({ value, name, label }) => {
      if (value && !/^https?:\/\/.+/.test(value)) {
        newErrors[name] = `${label}格式不正确，应以http://或https://开头`;
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // 保存配置
  const handleSave = () => {
    if (!validateForm()) {
      toast.error("表单验证失败", {
        description: "请检查并修正表单中的错误",
      });
      return;
    }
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
        { key: "site.social_discord", value: socialDiscord, type: "url" as const },
        { key: "site.social_github", value: socialGithub, type: "url" as const },
        { key: "site.social_medium", value: socialMedium, type: "url" as const },
        { key: "site.social_youtube", value: socialYoutube, type: "url" as const },
      ],
    });
  };

  // 处理文件上传到S3
  const uploadImageMutation = trpc.upload.uploadImage.useMutation();

  const handleImageUpload = async (file: File, type: "logo" | "favicon"): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const dataUrl = reader.result as string;
          const result = await uploadImageMutation.mutateAsync({
            dataUrl,
            filename: file.name,
            type,
          });
          resolve(result.url);
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = () => reject(new Error("文件读取失败"));
      reader.readAsDataURL(file);
    });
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
            <Label>Logo</Label>
            <ImageUpload
              value={logo}
              onChange={setLogo}
              onUpload={(file) => handleImageUpload(file, "logo")}
              label="点击上传Logo"
              previewSize="large"
            />
          </div>

          <div className="space-y-2">
            <Label>Favicon</Label>
            <ImageUpload
              value={favicon}
              onChange={setFavicon}
              onUpload={(file) => handleImageUpload(file, "favicon")}
              label="点击上传Favicon"
              previewSize="small"
            />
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
              onChange={(e) => {
                setContactEmail(e.target.value);
                if (errors.contactEmail) {
                  setErrors({ ...errors, contactEmail: "" });
                }
              }}
              placeholder="contact@luckyscan.com"
              className={errors.contactEmail ? "border-destructive" : ""}
            />
            {errors.contactEmail && (
              <p className="text-sm text-destructive">{errors.contactEmail}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="socialTwitter">Twitter / X</Label>
            <Input
              id="socialTwitter"
              value={socialTwitter}
              onChange={(e) => {
                setSocialTwitter(e.target.value);
                if (errors.socialTwitter) {
                  setErrors({ ...errors, socialTwitter: "" });
                }
              }}
              placeholder="https://twitter.com/luckyscan"
              className={errors.socialTwitter ? "border-destructive" : ""}
            />
            {errors.socialTwitter && (
              <p className="text-sm text-destructive">{errors.socialTwitter}</p>
            )}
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

          <div className="space-y-2">
            <Label htmlFor="socialDiscord">Discord</Label>
            <Input
              id="socialDiscord"
              value={socialDiscord}
              onChange={(e) => setSocialDiscord(e.target.value)}
              placeholder="https://discord.gg/luckyscan"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="socialGithub">GitHub</Label>
            <Input
              id="socialGithub"
              value={socialGithub}
              onChange={(e) => setSocialGithub(e.target.value)}
              placeholder="https://github.com/luckyscan"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="socialMedium">Medium</Label>
            <Input
              id="socialMedium"
              value={socialMedium}
              onChange={(e) => setSocialMedium(e.target.value)}
              placeholder="https://medium.com/@luckyscan"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="socialYoutube">YouTube</Label>
            <Input
              id="socialYoutube"
              value={socialYoutube}
              onChange={(e) => setSocialYoutube(e.target.value)}
              placeholder="https://youtube.com/@luckyscan"
            />
          </div>
        </CardContent>
      </Card>

      {/* 配置预览 */}
      <Card>
        <CardHeader>
          <CardTitle>配置预览</CardTitle>
          <CardDescription>
            实时预览当前配置效果
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Logo和Favicon预览 */}
          <div className="flex items-center gap-4 p-4 border border-border rounded-lg">
            {logo && (
              <img src={logo} alt="Logo" className="w-16 h-16 object-contain" />
            )}
            {favicon && (
              <img src={favicon} alt="Favicon" className="w-8 h-8 object-contain" />
            )}
            <div>
              <h3 className="font-semibold">{title || "网站标题"}</h3>
              <p className="text-sm text-muted-foreground">
                {description || "网站描述"}
              </p>
            </div>
          </div>

          {/* 联系方式预览 */}
          <div className="space-y-2">
            <p className="text-sm font-medium">联系方式</p>
            <div className="flex flex-wrap gap-2">
              {contactEmail && (
                <span className="text-xs px-2 py-1 bg-muted rounded">
                  邮箱: {contactEmail}
                </span>
              )}
              {socialTwitter && (
                <span className="text-xs px-2 py-1 bg-muted rounded">
                  Twitter
                </span>
              )}
              {socialTelegram && (
                <span className="text-xs px-2 py-1 bg-muted rounded">
                  Telegram
                </span>
              )}
              {socialDiscord && (
                <span className="text-xs px-2 py-1 bg-muted rounded">
                  Discord
                </span>
              )}
              {socialGithub && (
                <span className="text-xs px-2 py-1 bg-muted rounded">
                  GitHub
                </span>
              )}
              {socialMedium && (
                <span className="text-xs px-2 py-1 bg-muted rounded">
                  Medium
                </span>
              )}
              {socialYoutube && (
                <span className="text-xs px-2 py-1 bg-muted rounded">
                  YouTube
                </span>
              )}
            </div>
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
