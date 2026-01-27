import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Save, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import AutoRestartConfig from "./AutoRestartConfig";

/**
 * Telegram Bot配置组件
 */
export default function TelegramConfig() {
  const { toast } = useToast();
  
  const [webhookUrl, setWebhookUrl] = useState("");
  const [welcomeMessage, setWelcomeMessage] = useState("");
  const [botToken, setBotToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // 获取配置
  const { data: configs, refetch } = trpc.admin.getConfigsByPrefix.useQuery(
    { prefix: 'telegram.' },
    { enabled: true }
  );

  // 批量设置配置
  const batchSetMutation = trpc.admin.batchSetConfigs.useMutation({
    onSuccess: () => {
      toast({
        title: "保存成功",
        description: "Telegram Bot配置已更新",
      });
      refetch();
    },
    onError: (error) => {
      toast({
        title: "保存失败",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // 加载配置
  useEffect(() => {
    if (configs) {
      const configMap = new Map(configs.map(c => [c.configKey, c.configValue]));
      
      setWebhookUrl(configMap.get('telegram.webhook_url') || '');
      setWelcomeMessage(configMap.get('telegram.welcome_message') || '');
      setBotToken(configMap.get('telegram.bot_token') || '');
      
      setLoading(false);
    }
  }, [configs]);

  // 保存配置
  const handleSave = () => {
    setSaving(true);
    
    const configsToSave = [
      {
        key: 'telegram.webhook_url',
        value: webhookUrl,
        type: 'string' as const,
        description: 'Telegram Bot Webhook URL',
      },
      {
        key: 'telegram.welcome_message',
        value: welcomeMessage,
        type: 'string' as const,
        description: 'Telegram Bot欢迎消息',
      },
      {
        key: 'telegram.bot_token',
        value: botToken,
        type: 'string' as const,
        description: 'Telegram Bot Token',
      },
    ];

    batchSetMutation.mutate({ configs: configsToSave }, {
      onSettled: () => setSaving(false),
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Bot Token配置 */}
      <Card>
        <CardHeader>
          <CardTitle>Bot Token 配置</CardTitle>
          <CardDescription>
            配置 Telegram Bot 的 Token，实现开发环境和生产环境的 Bot 分离
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Bot Token</Label>
            <div className="flex gap-2">
              <Input
                type={showToken ? "text" : "password"}
                value={botToken}
                onChange={(e) => setBotToken(e.target.value)}
                placeholder="输入 Telegram Bot Token"
                className="flex-1"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowToken(!showToken)}
                className="px-3"
              >
                {showToken ? "👁️" : "🚫"}
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              从 <a href="https://t.me/BotFather" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">@BotFather</a> 获取 Bot Token
            </p>
          </div>

          <div className="pt-4 border-t">
            <div className="text-sm text-muted-foreground space-y-2">
              <p className="font-medium">使用说明：</p>
              <ul className="space-y-1">
                <li>• 如果配置了 Token，系统将优先使用数据库中的 Token</li>
                <li>• 如果未配置，将使用环境变量 TELEGRAM_BOT_TOKEN</li>
                <li>• 建议开发环境和生产环境使用不同的 Bot Token</li>
                <li>• 更新 Token 后需要重启服务器使配置生效</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Webhook配置 */}
      <Card>
        <CardHeader>
          <CardTitle>Webhook配置</CardTitle>
          <CardDescription>
            设置Telegram Bot的Webhook URL
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Webhook URL</Label>
            <Input
              type="url"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://luckyscan.ai/api/telegram/webhook"
            />
            <p className="text-sm text-muted-foreground">
              Telegram将向此URL发送消息更新
            </p>
          </div>

          <div className="pt-4 border-t">
            <div className="text-sm text-muted-foreground space-y-2">
              <p className="font-medium">当前Webhook状态：</p>
              <ul className="space-y-1">
                <li>• URL: {webhookUrl || '未设置'}</li>
                <li>• 设置Webhook需要调用Telegram Bot API</li>
                <li>• 更新后需要重启服务器使配置生效</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 自动重启配置 */}
      <AutoRestartConfig />

      {/* 消息配置 */}
      <Card>
        <CardHeader>
          <CardTitle>消息配置</CardTitle>
          <CardDescription>
            自定义Bot的欢迎消息和命令响应
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>欢迎消息</Label>
            <Textarea
              value={welcomeMessage}
              onChange={(e) => setWelcomeMessage(e.target.value)}
              placeholder="👋 欢迎使用LuckyScan！\n\n输入代币CA地址开始占卜..."
              rows={6}
            />
            <p className="text-sm text-muted-foreground">
              用户首次使用/start命令时显示的消息
            </p>
          </div>

          <div className="pt-4 border-t">
            <div className="text-sm text-muted-foreground space-y-2">
              <p className="font-medium">支持的Markdown格式：</p>
              <ul className="space-y-1">
                <li>• **粗体** - 使用 **文字**</li>
                <li>• *斜体* - 使用 *文字*</li>
                <li>• `代码` - 使用 `代码`</li>
                <li>• 链接 - 使用 [文字](URL)</li>
                <li>• Emoji - 直接使用 👋 🔮 ✨</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 操作按钮 */}
      <div className="flex items-center gap-4">
        <Button
          onClick={handleSave}
          disabled={saving}
          className="gap-2"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              保存中...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              保存配置
            </>
          )}
        </Button>

        <Button
          onClick={() => refetch()}
          variant="outline"
          className="gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          刷新
        </Button>
      </div>

      {/* 使用说明 */}
      <Card>
        <CardHeader>
          <CardTitle>使用说明</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p className="font-medium">配置生效流程：</p>
          <ol className="list-decimal list-inside space-y-1">
            <li>在上方表单中修改配置</li>
            <li>点击"保存配置"按钮</li>
            <li>配置将立即保存到数据库</li>
            <li>Bot服务会在下次请求时自动读取新配置</li>
          </ol>
          
          <p className="font-medium mt-4">注意事项：</p>
          <ul className="list-disc list-inside space-y-1">
            <li>Webhook URL必须是HTTPS协议</li>
            <li>Webhook URL必须公网可访问</li>
            <li>修改Webhook URL后需要通过Telegram Bot API设置</li>
            <li>欢迎消息支持Telegram Markdown格式</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
