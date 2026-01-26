import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { RefreshCw, CheckCircle2, XCircle, AlertTriangle, Settings, TestTube, Lock, Unlock, PlayCircle, Activity, Clock } from "lucide-react";
import { toast } from "sonner";
import { useState, useEffect } from "react";

/**
 * Webhook监控组件
 * 显示Telegram Webhook状态并提供手动重启功能
 */
export default function WebhookMonitor() {
  const { data: status, refetch, isLoading } = trpc.admin.getWebhookStatus.useQuery(undefined, {
    refetchInterval: 30000, // 每30秒自动刷新
  });
  
  const { data: config, refetch: refetchConfig } = trpc.admin.getWebhookConfig.useQuery();
  
  // Bot状态查询（每10秒刷新）
  const { data: botStatus, refetch: refetchBotStatus, isLoading: isBotStatusLoading } = trpc.admin.checkBotStatus.useQuery(undefined, {
    refetchInterval: 10000, // 每10秒自动刷新
  });
  
  // Bot性能指标查询（每30秒刷新）
  const { data: performance, refetch: refetchPerformance } = trpc.admin.getBotPerformance.useQuery(undefined, {
    refetchInterval: 30000, // 每30秒自动刷新
  });
  
  // Bot重启历史查询
  const { data: restartHistory, refetch: refetchHistory } = trpc.admin.getBotRestartHistory.useQuery();
  
  const [configMode, setConfigMode] = useState<'env' | 'manual'>('env');
  const [manualUrl, setManualUrl] = useState('');
  const [showConfig, setShowConfig] = useState(false);
  const [showRestartDialog, setShowRestartDialog] = useState(false);
  
  const restartMutation = trpc.admin.restartWebhook.useMutation({
    onSuccess: () => {
      toast.success('Webhook重启成功');
      refetch();
      refetchBotStatus();
      refetchPerformance();
      refetchHistory();
    },
    onError: (error) => {
      toast.error(`Webhook重启失败: ${error.message}`);
    },
  });
  
  const startBotMutation = trpc.admin.startBot.useMutation({
    onSuccess: (data) => {
      toast.success(data.message || 'Bot启动成功');
      refetch();
      refetchBotStatus();
      refetchPerformance();
      refetchHistory();
    },
    onError: (error) => {
      toast.error(`Bot启动失败: ${error.message}`);
    },
  });
  
  const updateWebhookMutation = trpc.admin.updateWebhook.useMutation({
    onSuccess: () => {
      toast.success('Webhook URL更新成功');
      refetch();
      refetchConfig();
      setShowConfig(false);
    },
    onError: (error) => {
      toast.error(`更新失败: ${error.message}`);
    },
  });
  
  const testWebhookMutation = trpc.admin.testWebhook.useMutation({
    onSuccess: (data) => {
      if (data.success) {
        toast.success(`连接成功！响应时间: ${data.responseTime}ms`);
      } else {
        toast.error(`连接失败: ${data.error}`);
      }
    },
    onError: (error) => {
      toast.error(`测试失败: ${error.message}`);
    },
  });
  
  const toggleLockMutation = trpc.admin.toggleWebhookLock.useMutation({
    onSuccess: (data: { success: boolean; locked: boolean }) => {
      toast.success(data.locked ? '配置已锁定' : '配置已解锁');
      refetch();
      refetchConfig();
    },
    onError: (error: any) => {
      toast.error(`操作失败: ${error.message}`);
    },
  });
  
  const restartServerMutation = trpc.site.restartServer.useMutation({
    onSuccess: () => {
      toast.success('服务器重启成功，请稍后刷新页面');
      // 5秒后自动刷新页面
      setTimeout(() => {
        window.location.reload();
      }, 5000);
    },
    onError: (error) => {
      toast.error(`重启失败: ${error.message}`);
    },
  });
  
  const handleRestartServer = () => {
    setShowRestartDialog(true);
  };
  
  const confirmRestartServer = () => {
    restartServerMutation.mutate();
    setShowRestartDialog(false);
  };
  
  const handleRestart = async () => {
    if (confirm('确定要重启Telegram Webhook吗？')) {
      restartMutation.mutate();
    }
  };
  
  const handleStartBot = async () => {
    if (confirm('确定要启动Telegram Bot吗？')) {
      startBotMutation.mutate();
    }
  };
  
  const handleUpdateWebhook = () => {
    if (configMode === 'manual') {
      if (!manualUrl) {
        toast.error('请输入Webhook URL');
        return;
      }
      if (!manualUrl.startsWith('https://')) {
        toast.error('Webhook URL必须使用HTTPS');
        return;
      }
    }
    
    updateWebhookMutation.mutate({
      url: configMode === 'manual' ? manualUrl : undefined,
      useEnvUrl: configMode === 'env',
    });
  };
  
  const handleTestConnection = () => {
    const testUrl = configMode === 'manual' ? manualUrl : (config?.envUrl || '');
    if (!testUrl) {
      toast.error('请先输入URL');
      return;
    }
    testWebhookMutation.mutate({ url: testUrl });
  };
  
  // 初始化配置模式
  useEffect(() => {
    console.log('[WebhookMonitor] config changed:', config);
    if (config) {
      console.log('[WebhookMonitor] Setting configMode to:', config.configMode || 'env');
      console.log('[WebhookMonitor] Setting manualUrl to:', config.configuredUrl || '');
      setConfigMode(config.configMode || 'env');
      setManualUrl(config.configuredUrl || '');
    }
  }, [config]);
  
  const formatDate = (date: Date | null | undefined) => {
    if (!date) return '从未';
    return new Date(date).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };
  
  const getStatusBadge = () => {
    if (!status) return null;
    
    if (status.isActive) {
      return (
        <Badge variant="default" className="bg-green-500 hover:bg-green-600">
          <CheckCircle2 className="w-3 h-3 mr-1" />
          正常运行
        </Badge>
      );
    } else {
      return (
        <Badge variant="destructive">
          <XCircle className="w-3 h-3 mr-1" />
          已掉线
        </Badge>
      );
    }
  };
  
  const getErrorBadge = () => {
    if (!status || !status.errorCount || status.errorCount === 0) return null;
    
    if (status.errorCount >= 3) {
      return (
        <Badge variant="destructive">
          <AlertTriangle className="w-3 h-3 mr-1" />
          {status.errorCount} 次错误
        </Badge>
      );
    } else {
      return (
        <Badge variant="secondary" className="bg-yellow-500/20 text-yellow-700 dark:text-yellow-400">
          <AlertTriangle className="w-3 h-3 mr-1" />
          {status.errorCount} 次错误
        </Badge>
      );
    }
  };
  
  return (
    <>
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            Telegram Webhook 状态
            {isLoading && <RefreshCw className="w-4 h-4 animate-spin text-muted-foreground" />}
          </CardTitle>
          <Button 
            onClick={() => refetch()} 
            variant="outline" 
            size="sm"
            disabled={isLoading}
          >
            <RefreshCw className="w-4 h-4 mr-1" />
            刷新
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* 状态概览 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Webhook状态 */}
            <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
              <span className="font-medium">Webhook状态</span>
              <div className="flex items-center gap-2">
                {getStatusBadge()}
                {getErrorBadge()}
              </div>
            </div>
            
            {/* Bot运行状态 */}
            <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-muted-foreground" />
                <span className="font-medium">Bot状态</span>
              </div>
              <div className="flex items-center gap-2">
                {isBotStatusLoading ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-muted-foreground" />
                ) : botStatus?.running ? (
                  <Badge variant="default" className="bg-blue-500 hover:bg-blue-600">
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                    运行中
                  </Badge>
                ) : (
                  <Badge variant="secondary">
                    <XCircle className="w-3 h-3 mr-1" />
                    已停止
                  </Badge>
                )}
                {botStatus?.pendingUpdates !== undefined && botStatus.pendingUpdates > 0 && (
                  <Badge variant="secondary" className="bg-yellow-500/20 text-yellow-700 dark:text-yellow-400">
                    {botStatus.pendingUpdates} 条待处理
                  </Badge>
                )}
              </div>
            </div>
          </div>
          
          {/* Webhook URL */}
          {status?.webhookUrl && (
            <div className="space-y-2">
              <span className="text-sm font-medium">Webhook URL</span>
              <div className="p-3 bg-muted/30 rounded text-sm font-mono break-all">
                {status.webhookUrl}
              </div>
            </div>
          )}
          
          {/* 时间信息 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <span className="text-sm text-muted-foreground">最后检查</span>
              <p className="text-sm font-medium">{formatDate(status?.lastCheckAt)}</p>
            </div>
            
            <div className="space-y-1">
              <span className="text-sm text-muted-foreground">最后成功</span>
              <p className="text-sm font-medium text-green-600 dark:text-green-400">
                {formatDate(status?.lastSuccessAt)}
              </p>
            </div>
            
            {status?.lastErrorAt && (
              <div className="space-y-1">
                <span className="text-sm text-muted-foreground">最后错误</span>
                <p className="text-sm font-medium text-red-600 dark:text-red-400">
                  {formatDate(status.lastErrorAt)}
                </p>
              </div>
            )}
          </div>
          
          {/* 错误信息 */}
          {status?.lastErrorMessage && (
            <div className="space-y-2">
              <span className="text-sm font-medium text-destructive">错误信息</span>
              <div className="p-3 bg-destructive/10 border border-destructive/20 rounded text-sm">
                {status.lastErrorMessage}
              </div>
            </div>
          )}
          
          {/* Webhook URL配置 */}
          <div className="pt-4 border-t space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">配置 Webhook URL</span>
              <Button 
                onClick={() => setShowConfig(!showConfig)}
                variant="ghost"
                size="sm"
              >
                <Settings className="w-4 h-4 mr-1" />
                {showConfig ? '隐藏配置' : '显示配置'}
              </Button>
            </div>
            
            {showConfig && (
              <div className="space-y-4 p-4 bg-muted/30 rounded-lg">
                {/* 配置方式选择 */}
                <RadioGroup value={configMode} onValueChange={(v) => setConfigMode(v as 'env' | 'manual')}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="env" id="env" />
                    <Label htmlFor="env" className="cursor-pointer">
                      使用环境变量 (PUBLIC_DOMAIN)
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="manual" id="manual" />
                    <Label htmlFor="manual" className="cursor-pointer">
                      手动配置 URL
                    </Label>
                  </div>
                </RadioGroup>
                
                {/* 环境变量显示 */}
                {configMode === 'env' && config?.envUrl && (
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">当前环境变量</Label>
                    <div className="p-2 bg-background rounded text-sm font-mono break-all">
                      {config.envUrl}
                    </div>
                  </div>
                )}
                
                {/* 手动配置输入 */}
                {configMode === 'manual' && (
                  <div className="space-y-2">
                    <Label htmlFor="manual-url">Webhook URL</Label>
                    <Input 
                      id="manual-url"
                      type="url"
                      placeholder="https://your-domain.com"
                      value={manualUrl}
                      onChange={(e) => setManualUrl(e.target.value)}
                      className="font-mono text-sm"
                    />
                    <p className="text-xs text-muted-foreground">
                      请输入基础URL，系统会自动添加 /api/telegram/webhook
                    </p>
                  </div>
                )}
                
                {/* Telegram服务器状态 */}
                {config?.telegramUrl && (
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Telegram服务器当前URL</Label>
                    <div className="p-2 bg-background rounded text-sm font-mono break-all">
                      {config.telegramUrl}
                    </div>
                    {config.telegramInfo?.pending_update_count > 0 && (
                      <p className="text-xs text-yellow-600 dark:text-yellow-400">
                        ⚠️ 有 {config.telegramInfo.pending_update_count} 条待处理消息
                      </p>
                    )}
                  </div>
                )}
                
                {/* 配置锁定开关 */}
                <div className="flex items-center justify-between p-3 bg-background rounded-lg border">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {config?.configLocked ? (
                        <Lock className="w-4 h-4 text-blue-600" />
                      ) : (
                        <Unlock className="w-4 h-4 text-muted-foreground" />
                      )}
                      <Label htmlFor="config-lock" className="cursor-pointer font-medium">
                        锁定配置
                      </Label>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      锁定后健康检查不会自动修改Webhook URL
                    </p>
                  </div>
                  <Switch 
                    id="config-lock"
                    checked={config?.configLocked || false}
                    onCheckedChange={(checked) => toggleLockMutation.mutate({ locked: checked })}
                    disabled={toggleLockMutation.isPending}
                  />
                </div>
                
                {/* 配置历史 */}
                {config?.lastConfiguredAt && (
                  <div className="text-xs text-muted-foreground">
                    最后配置: {formatDate(config.lastConfiguredAt)} 由 {config.lastConfiguredBy}
                  </div>
                )}
                
                {/* 操作按钮 */}
                <div className="flex gap-2">
                  <Button 
                    onClick={handleTestConnection}
                    variant="outline"
                    size="sm"
                    disabled={testWebhookMutation.isPending}
                    className="flex-1"
                  >
                    {testWebhookMutation.isPending ? (
                      <>
                        <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                        测试中...
                      </>
                    ) : (
                      <>
                        <TestTube className="w-4 h-4 mr-1" />
                        测试连接
                      </>
                    )}
                  </Button>
                  <Button 
                    onClick={handleUpdateWebhook}
                    disabled={updateWebhookMutation.isPending}
                    className="flex-1"
                  >
                    {updateWebhookMutation.isPending ? (
                      <>
                        <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                        更新中...
                      </>
                    ) : (
                      '保存并更新'
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>
          
          {/* 操作按钮 */}
          <div className="pt-4 border-t space-y-3">
            {/* 一键启动Bot按钮 */}
            {!botStatus?.running && (
              <Button 
                onClick={handleStartBot} 
                disabled={startBotMutation.isPending}
                className="w-full"
                variant="default"
              >
                {startBotMutation.isPending ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    启动中...
                  </>
                ) : (
                  <>
                    <PlayCircle className="w-4 h-4 mr-2" />
                    一键启动Bot
                  </>
                )}
              </Button>
            )}
            
            {/* 重启Webhook按钮 */}
            <Button 
              onClick={handleRestart} 
              disabled={restartMutation.isPending}
              className="w-full"
              variant={status?.isActive ? "outline" : "default"}
            >
              {restartMutation.isPending ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  重启中...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  手动重启Webhook
                </>
              )}
            </Button>
            
            {/* 重启服务器按钮 */}
            <Button 
              onClick={handleRestartServer} 
              disabled={restartServerMutation.isPending}
              className="w-full"
              variant="destructive"
            >
              {restartServerMutation.isPending ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  重启中...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  重启服务器
                </>
              )}
            </Button>
          </div>
          
          {/* Bot性能指标 */}
          <div className="pt-4 border-t">
            <h3 className="text-sm font-semibold mb-3">性能指标（今日）</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="p-3 bg-muted/30 rounded-lg">
                <div className="text-xs text-muted-foreground mb-1">处理消息数</div>
                <div className="text-2xl font-bold">{performance?.todayMessages || 0}</div>
              </div>
              <div className="p-3 bg-muted/30 rounded-lg">
                <div className="text-xs text-muted-foreground mb-1">成功率</div>
                <div className="text-2xl font-bold">{performance?.successRate?.toFixed(1) || '0.0'}%</div>
              </div>
              <div className="p-3 bg-muted/30 rounded-lg">
                <div className="text-xs text-muted-foreground mb-1">平均响应</div>
                <div className="text-2xl font-bold">{performance?.avgResponseTime || 0}ms</div>
              </div>
            </div>
          </div>
          
          {/* Bot重启历史 */}
          {restartHistory && restartHistory.length > 0 && (
            <div className="pt-4 border-t">
              <h3 className="text-sm font-semibold mb-3">重启历史（最近10条）</h3>
              <div className="space-y-2">
                {restartHistory.map((record) => (
                  <div key={record.id} className="flex items-center justify-between p-2 bg-muted/20 rounded text-xs">
                    <div className="flex items-center gap-2 flex-1">
                      <Clock className="w-3 h-3 text-muted-foreground" />
                      <span className="text-muted-foreground">
                        {new Date(record.createdAt).toLocaleString('zh-CN')}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">
                        {record.reason === 'manual' ? '手动启动' : 
                         record.reason === 'manual_restart' ? '手动重启' :
                         record.reason === 'auto_startup_check' ? '自动检查' : record.reason}
                      </span>
                      <span className="text-muted-foreground">·</span>
                      <span className="text-muted-foreground">{record.operator}</span>
                      {record.success ? (
                        <CheckCircle2 className="w-3 h-3 text-green-500" />
                      ) : (
                        <XCircle className="w-3 h-3 text-red-500" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* 说明文字 */}
          <div className="text-xs text-muted-foreground space-y-1 pt-2 border-t">
            <p>• Webhook每1分钟自动检查一次健康状态</p>
            <p>• Bot状态每10秒刷新一次，停止后5分钟内自动重启</p>
            <p>• 检测到掉线会自动尝试恢复（最多5次，指数退避）</p>
            <p>• 连续错误3次以上会发送通知给管理员</p>
          </div>
        </div>
      </CardContent>
    </Card>
    
    {/* 重启服务器确认对话框 */}
    <AlertDialog open={showRestartDialog} onOpenChange={setShowRestartDialog}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>确认重启服务器</AlertDialogTitle>
          <AlertDialogDescription>
            这将会中断所有当前连接，并使Webhook配置生效。服务器将在几秒钟后重新启动。
            <br /><br />
            您确定要继续吗？
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>取消</AlertDialogCancel>
          <AlertDialogAction onClick={confirmRestartServer}>
            确认重启
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
}
