import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

/**
 * Webhook监控组件
 * 显示Telegram Webhook状态并提供手动重启功能
 */
export default function WebhookMonitor() {
  const { data: status, refetch, isLoading } = trpc.admin.getWebhookStatus.useQuery(undefined, {
    refetchInterval: 30000, // 每30秒自动刷新
  });
  
  const restartMutation = trpc.admin.restartWebhook.useMutation({
    onSuccess: () => {
      toast.success('Webhook重启成功');
      refetch();
    },
    onError: (error) => {
      toast.error(`Webhook重启失败: ${error.message}`);
    },
  });
  
  const handleRestart = async () => {
    if (confirm('确定要重启Telegram Webhook吗？')) {
      restartMutation.mutate();
    }
  };
  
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
          <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
            <span className="font-medium">运行状态</span>
            <div className="flex items-center gap-2">
              {getStatusBadge()}
              {getErrorBadge()}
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
          
          {/* 操作按钮 */}
          <div className="pt-4 border-t">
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
          </div>
          
          {/* 说明文字 */}
          <div className="text-xs text-muted-foreground space-y-1 pt-2 border-t">
            <p>• Webhook每1分钟自动检查一次健康状态</p>
            <p>• 检测到掉线会自动尝试恢复（最多5次，指数退避）</p>
            <p>• 连续错误3次以上会发送通知给管理员</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
