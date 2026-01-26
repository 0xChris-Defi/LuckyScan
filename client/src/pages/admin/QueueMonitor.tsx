/**
 * 队列监控页面
 * 实时追踪和管理Telegram Bot分析任务队列
 */

import { useState, useEffect } from 'react';
import { trpc } from '@/lib/trpc';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Loader2, 
  RefreshCw, 
  Trash2,
  AlertCircle,
  TrendingUp,
  Activity,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { zhCN } from 'date-fns/locale';

type TaskStatus = 'all' | 'pending' | 'processing' | 'completed' | 'failed';

export default function QueueMonitor() {
  const [selectedStatus, setSelectedStatus] = useState<TaskStatus>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);

  // 获取队列统计数据
  const { data: stats, refetch: refetchStats } = trpc.queueMonitor.getQueueStats.useQuery(
    undefined,
    {
      refetchInterval: 5000, // 每5秒自动刷新
    }
  );

  // 获取任务列表
  const { data: taskListData, refetch: refetchTaskList } = trpc.queueMonitor.getTaskList.useQuery(
    {
      status: selectedStatus,
      page: currentPage,
      pageSize: 20,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    },
    {
      refetchInterval: 5000, // 每5秒自动刷新
    }
  );

  // 获取任务详情
  const { data: taskDetail } = trpc.queueMonitor.getTaskDetail.useQuery(
    { taskId: selectedTaskId! },
    {
      enabled: selectedTaskId !== null,
    }
  );

  // 重试任务
  const retryTaskMutation = trpc.queueMonitor.retryTask.useMutation({
    onSuccess: () => {
      refetchStats();
      refetchTaskList();
    },
  });

  // 批量重试失败任务
  const retryAllFailedMutation = trpc.queueMonitor.retryAllFailed.useMutation({
    onSuccess: () => {
      refetchStats();
      refetchTaskList();
    },
  });

  // 清理旧任务
  const cleanupMutation = trpc.queueMonitor.cleanupOldTasks.useMutation({
    onSuccess: () => {
      refetchStats();
      refetchTaskList();
    },
  });

  // 删除任务
  const deleteTaskMutation = trpc.queueMonitor.deleteTask.useMutation({
    onSuccess: () => {
      refetchStats();
      refetchTaskList();
      setIsDetailDialogOpen(false);
    },
  });

  // 状态筛选改变时重置页码
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedStatus]);

  // 获取状态对应的图标和颜色
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return (
          <Badge variant="secondary" className="gap-1">
            <Clock className="w-3 h-3" />
            待处理
          </Badge>
        );
      case 'processing':
        return (
          <Badge variant="default" className="gap-1">
            <Loader2 className="w-3 h-3 animate-spin" />
            处理中
          </Badge>
        );
      case 'completed':
        return (
          <Badge variant="default" className="gap-1 bg-green-500">
            <CheckCircle2 className="w-3 h-3" />
            已完成
          </Badge>
        );
      case 'failed':
        return (
          <Badge variant="destructive" className="gap-1">
            <XCircle className="w-3 h-3" />
            失败
          </Badge>
        );
      default:
        return <Badge>{status}</Badge>;
    }
  };

  // 格式化时间
  const formatTime = (date: Date | null) => {
    if (!date) return '-';
    return formatDistanceToNow(new Date(date), { addSuffix: true, locale: zhCN });
  };

  // 计算处理时间
  const getProcessingTime = (startedAt: Date | null, completedAt: Date | null) => {
    if (!startedAt || !completedAt) return '-';
    const duration = new Date(completedAt).getTime() - new Date(startedAt).getTime();
    return `${Math.round(duration / 1000)}秒`;
  };

  return (
    <div className="container mx-auto py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">队列监控</h1>
          <p className="text-muted-foreground">实时追踪和管理Telegram Bot分析任务</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => {
              refetchStats();
              refetchTaskList();
            }}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            刷新
          </Button>
          <Button
            variant="outline"
            onClick={() => retryAllFailedMutation.mutate()}
            disabled={retryAllFailedMutation.isPending || !stats?.statusCounts.failed}
          >
            {retryAllFailedMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            重试所有失败任务
          </Button>
          <Button
            variant="outline"
            onClick={() => cleanupMutation.mutate()}
            disabled={cleanupMutation.isPending}
          >
            {cleanupMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            清理旧任务
          </Button>
        </div>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">待处理</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-muted-foreground" />
              <span className="text-3xl font-bold">{stats?.statusCounts.pending || 0}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">处理中</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
              <span className="text-3xl font-bold">{stats?.statusCounts.processing || 0}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">已完成</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-green-500" />
              <span className="text-3xl font-bold">{stats?.statusCounts.completed || 0}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">失败</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <XCircle className="w-5 h-5 text-red-500" />
              <span className="text-3xl font-bold">{stats?.statusCounts.failed || 0}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 性能指标 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Activity className="w-4 h-4" />
              平均处理时间
            </CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-2xl font-bold">
              {stats?.performance.averageProcessingTime || 0}秒
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              成功率
            </CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-2xl font-bold text-green-500">
              {stats?.performance.successRate || 0}%
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              失败率
            </CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-2xl font-bold text-red-500">
              {stats?.performance.failureRate || 0}%
            </span>
          </CardContent>
        </Card>
      </div>

      {/* 任务列表 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>任务列表</CardTitle>
              <CardDescription>
                共 {taskListData?.pagination.total || 0} 个任务
              </CardDescription>
            </div>
            <Select
              value={selectedStatus}
              onValueChange={(value) => setSelectedStatus(value as TaskStatus)}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="筛选状态" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部</SelectItem>
                <SelectItem value="pending">待处理</SelectItem>
                <SelectItem value="processing">处理中</SelectItem>
                <SelectItem value="completed">已完成</SelectItem>
                <SelectItem value="failed">失败</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>合约地址</TableHead>
                <TableHead>用户</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>创建时间</TableHead>
                <TableHead>处理时间</TableHead>
                <TableHead>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {taskListData?.tasks.map((task) => (
                <TableRow key={task.id}>
                  <TableCell className="font-mono">{task.id}</TableCell>
                  <TableCell className="font-mono text-xs">
                    {task.contractAddress.slice(0, 6)}...{task.contractAddress.slice(-4)}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {task.chatId}
                  </TableCell>
                  <TableCell>{getStatusBadge(task.status)}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatTime(task.createdAt)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {getProcessingTime(task.startedAt, task.completedAt)}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedTaskId(task.id);
                          setIsDetailDialogOpen(true);
                        }}
                      >
                        详情
                      </Button>
                      {task.status === 'failed' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => retryTaskMutation.mutate({ taskId: task.id })}
                          disabled={retryTaskMutation.isPending}
                        >
                          <RefreshCw className="w-3 h-3" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {/* 分页 */}
          {taskListData && taskListData.pagination.totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-muted-foreground">
                第 {taskListData.pagination.page} / {taskListData.pagination.totalPages} 页
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  上一页
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(currentPage + 1)}
                  disabled={currentPage === taskListData.pagination.totalPages}
                >
                  下一页
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 任务详情弹窗 */}
      <Dialog open={isDetailDialogOpen} onOpenChange={setIsDetailDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>任务详情 #{selectedTaskId}</DialogTitle>
            <DialogDescription>查看任务的完整信息和错误日志</DialogDescription>
          </DialogHeader>

          {taskDetail && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm font-medium text-muted-foreground">状态</div>
                  <div className="mt-1">{getStatusBadge(taskDetail.status)}</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground">重试次数</div>
                  <div className="mt-1">{taskDetail.retryCount} / 3</div>
                </div>
              </div>

              <div>
                <div className="text-sm font-medium text-muted-foreground">合约地址</div>
                <div className="mt-1 font-mono text-sm break-all">
                  {taskDetail.contractAddress}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm font-medium text-muted-foreground">聊天ID</div>
                  <div className="mt-1 font-mono text-sm">{taskDetail.chatId}</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground">消息ID</div>
                  <div className="mt-1 font-mono text-sm">{taskDetail.messageId}</div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <div className="text-sm font-medium text-muted-foreground">创建时间</div>
                  <div className="mt-1 text-sm">
                    {new Date(taskDetail.createdAt).toLocaleString('zh-CN')}
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground">开始时间</div>
                  <div className="mt-1 text-sm">
                    {taskDetail.startedAt
                      ? new Date(taskDetail.startedAt).toLocaleString('zh-CN')
                      : '-'}
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground">完成时间</div>
                  <div className="mt-1 text-sm">
                    {taskDetail.completedAt
                      ? new Date(taskDetail.completedAt).toLocaleString('zh-CN')
                      : '-'}
                  </div>
                </div>
              </div>

              {taskDetail.errorMessage && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-2">错误信息</div>
                  <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-md p-3">
                    <pre className="text-sm text-red-600 dark:text-red-400 whitespace-pre-wrap">
                      {taskDetail.errorMessage}
                    </pre>
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-4">
                {taskDetail.status === 'failed' && (
                  <Button
                    onClick={() => {
                      retryTaskMutation.mutate({ taskId: taskDetail.id });
                      setIsDetailDialogOpen(false);
                    }}
                    disabled={retryTaskMutation.isPending}
                  >
                    {retryTaskMutation.isPending && (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    )}
                    重试任务
                  </Button>
                )}
                <Button
                  variant="destructive"
                  onClick={() => deleteTaskMutation.mutate({ taskId: taskDetail.id })}
                  disabled={deleteTaskMutation.isPending}
                >
                  {deleteTaskMutation.isPending && (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  )}
                  <Trash2 className="w-4 h-4 mr-2" />
                  删除任务
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
