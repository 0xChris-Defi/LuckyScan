import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Save, Play, CheckCircle2, XCircle, Clock, RotateCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription } from "@/components/ui/alert";

/**
 * Webhook 自动重启配置组件
 */
export default function AutoRestartConfig() {
  const { toast } = useToast();
  
  const [enabled, setEnabled] = useState(false);
  const [checkInterval, setCheckInterval] = useState(60);
  const [maxRetries, setMaxRetries] = useState(3);
  const [errorThreshold, setErrorThreshold] = useState(3);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  // 获取配置
  const { data: config, refetch } = trpc.admin.getAutoRestartConfig.useQuery(undefined, {
    enabled: true,
    refetchInterval: 10000, // 每10秒刷新一次状态
  });

  // 更新配置
  const updateMutation = trpc.admin.updateAutoRestartConfig.useMutation({
    onSuccess: () => {
      toast({
        title: "保存成功",
        description: "自动重启配置已更新",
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

  // 测试重启
  const testMutation = trpc.admin.testAutoRestart.useMutation({
    onSuccess: (result) => {
      toast({
        title: result.success ? "测试成功" : "测试失败",
        description: result.message,
        variant: result.success ? "default" : "destructive",
      });
      refetch();
    },
    onError: (error) => {
      toast({
        title: "测试失败",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // 加载配置
  useEffect(() => {
    if (config) {
      setEnabled(config.enabled);
      setCheckInterval(config.checkInterval);
      setMaxRetries(config.maxRetries);
      setErrorThreshold(config.errorThreshold);
      setLoading(false);
    }
  }, [config]);

  // 保存配置
  const handleSave = () => {
    setSaving(true);
    updateMutation.mutate(
      {
        enabled,
        checkInterval,
        maxRetries,
        errorThreshold,
      },
      {
        onSettled: () => setSaving(false),
      }
    );
  };

  // 测试重启
  const handleTest = () => {
    setTesting(true);
    testMutation.mutate(undefined, {
      onSettled: () => setTesting(false),
    });
  };

  // 快速切换开关
  const handleToggle = (checked: boolean) => {
    setEnabled(checked);
    setSaving(true);
    updateMutation.mutate(
      { enabled: checked },
      {
        onSettled: () => setSaving(false),
      }
    );
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-accent" />
        </CardContent>
      </Card>
    );
  }

  const status = config?.status;
  const lastRestartAt = status?.lastRestartAt ? new Date(status.lastRestartAt) : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <RotateCw className="w-5 h-5" />
          Webhook 自动重启配置
        </CardTitle>
        <CardDescription>
          当 Webhook 掉线时自动尝试重新连接，减少人工干预
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* 功能开关 */}
        <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/30">
          <div className="space-y-1">
            <Label className="text-base font-semibold">启用自动重启</Label>
            <p className="text-sm text-muted-foreground">
              {enabled ? "自动重启功能已启用" : "自动重启功能已禁用"}
            </p>
          </div>
          <Switch
            checked={enabled}
            onCheckedChange={handleToggle}
            disabled={saving}
          />
        </div>

        {/* 运行状态 */}
        {enabled && (
          <Alert>
            <AlertDescription className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">自动重启状态</span>
                <div className="flex items-center gap-2">
                  {enabled ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      <span className="text-sm text-green-600 dark:text-green-400">已启用</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-500">已禁用</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">上次自动重启</span>
                <span className="text-sm text-muted-foreground">
                  {lastRestartAt
                    ? lastRestartAt.toLocaleString('zh-CN')
                    : '从未重启'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">累计重启次数</span>
                <span className="text-sm text-muted-foreground">
                  {status?.restartCount || 0} 次
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">连续失败次数</span>
                <span className={`text-sm font-medium ${
                  (status?.consecutiveFailures || 0) >= errorThreshold
                    ? 'text-red-500'
                    : 'text-muted-foreground'
                }`}>
                  {status?.consecutiveFailures || 0} / {errorThreshold}
                </span>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* 高级配置 */}
        <div className="space-y-4 p-4 border rounded-lg">
          <h4 className="text-sm font-semibold">高级配置</h4>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label className="text-sm">健康检查间隔（秒）</Label>
              <Input
                type="number"
                min={30}
                max={300}
                value={checkInterval}
                onChange={(e) => setCheckInterval(parseInt(e.target.value) || 60)}
                disabled={!enabled}
              />
              <p className="text-xs text-muted-foreground">
                范围：30-300 秒
              </p>
            </div>

            <div className="space-y-2">
              <Label className="text-sm">最大重试次数</Label>
              <Input
                type="number"
                min={1}
                max={5}
                value={maxRetries}
                onChange={(e) => setMaxRetries(parseInt(e.target.value) || 3)}
                disabled={!enabled}
              />
              <p className="text-xs text-muted-foreground">
                范围：1-5 次
              </p>
            </div>

            <div className="space-y-2">
              <Label className="text-sm">错误触发阈值</Label>
              <Input
                type="number"
                min={1}
                max={10}
                value={errorThreshold}
                onChange={(e) => setErrorThreshold(parseInt(e.target.value) || 3)}
                disabled={!enabled}
              />
              <p className="text-xs text-muted-foreground">
                连续失败多少次后触发重启
              </p>
            </div>
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="flex items-center gap-3">
          <Button
            onClick={handleSave}
            disabled={saving || !enabled}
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
            onClick={handleTest}
            disabled={testing}
            variant="outline"
            className="gap-2"
          >
            {testing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                测试中...
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                测试重启
              </>
            )}
          </Button>
        </div>

        {/* 使用说明 */}
        <div className="text-sm text-muted-foreground space-y-2 p-4 bg-muted/30 rounded-lg">
          <p className="font-medium">工作原理：</p>
          <ul className="space-y-1 list-disc list-inside">
            <li>定期检测 Webhook 连接状态（URL 匹配、错误消息、消息积压）</li>
            <li>检测到异常时自动尝试重新设置 Webhook（带重试机制）</li>
            <li>重试失败后通过通知系统告警</li>
            <li>所有操作都会记录到重启历史</li>
          </ul>

          <p className="font-medium mt-3">注意事项：</p>
          <ul className="space-y-1 list-disc list-inside">
            <li>建议检查间隔设置为 60 秒（避免过于频繁）</li>
            <li>重试次数建议 3 次（平衡恢复速度和 API 限流）</li>
            <li>错误阈值建议 3 次（避免误判短暂网络波动）</li>
            <li>频繁重启可能说明存在根本性问题，请检查 Webhook URL 配置</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
