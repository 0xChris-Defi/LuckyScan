import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { format } from "date-fns";

/**
 * 操作日志组件
 */
export default function AdminLogs() {
  const [page, setPage] = useState(0);
  const pageSize = 20;

  // 获取日志
  const { data: logs, isLoading, refetch } = trpc.admin.getLogs.useQuery({
    limit: pageSize,
    offset: page * pageSize,
  });

  // 格式化时间
  const formatDate = (date: Date | string) => {
    try {
      return format(new Date(date), "yyyy-MM-dd HH:mm:ss");
    } catch {
      return String(date);
    }
  };

  // 格式化操作类型
  const formatAction = (action: string) => {
    const actionMap: Record<string, string> = {
      'CREATE_CONFIG': '创建配置',
      'UPDATE_CONFIG': '更新配置',
      'DELETE_CONFIG': '删除配置',
    };
    return actionMap[action] || action;
  };

  // 格式化配置值
  const formatValue = (value: string | null) => {
    if (value === null) return <span className="text-muted-foreground">null</span>;
    if (value.length > 50) return value.substring(0, 50) + '...';
    return value;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 操作栏 */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          共 {logs?.length || 0} 条记录
        </div>
        <Button
          onClick={() => refetch()}
          variant="outline"
          size="sm"
          className="gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          刷新
        </Button>
      </div>

      {/* 日志表格 */}
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[180px]">时间</TableHead>
              <TableHead className="w-[120px]">操作人</TableHead>
              <TableHead className="w-[120px]">操作类型</TableHead>
              <TableHead>配置项</TableHead>
              <TableHead>旧值</TableHead>
              <TableHead>新值</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs && logs.length > 0 ? (
              logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="font-mono text-xs">
                    {formatDate(log.createdAt)}
                  </TableCell>
                  <TableCell>{log.adminUser}</TableCell>
                  <TableCell>
                    <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                      log.action === 'CREATE_CONFIG' ? 'bg-green-500/10 text-green-500' :
                      log.action === 'UPDATE_CONFIG' ? 'bg-blue-500/10 text-blue-500' :
                      log.action === 'DELETE_CONFIG' ? 'bg-red-500/10 text-red-500' :
                      'bg-gray-500/10 text-gray-500'
                    }`}>
                      {formatAction(log.action)}
                    </span>
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {log.targetConfig}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {formatValue(log.oldValue)}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {formatValue(log.newValue)}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                  暂无操作日志
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* 分页 */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          第 {page + 1} 页
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={() => setPage(Math.max(0, page - 1))}
            disabled={page === 0}
            variant="outline"
            size="sm"
            className="gap-2"
          >
            <ChevronLeft className="w-4 h-4" />
            上一页
          </Button>
          <Button
            onClick={() => setPage(page + 1)}
            disabled={!logs || logs.length < pageSize}
            variant="outline"
            size="sm"
            className="gap-2"
          >
            下一页
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
