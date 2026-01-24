import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, Download, Search, ChevronDown, ChevronUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import DivinationReportDetail from "./DivinationReportDetail";

/**
 * 查询记录页面
 * 显示用户的代币查询历史，支持筛选和导出
 */
export default function QueryLogs() {
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [userId, setUserId] = useState("");
  const [contractAddress, setContractAddress] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [scoreRange, setScoreRange] = useState<"0-20" | "20-40" | "40-60" | "60-80" | "80-100" | "">("");
  const [rating, setRating] = useState<"大凶" | "凶" | "中平" | "吉" | "大吉" | "">("");
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());

  // 获取查询记录
  const { data, isLoading, refetch } = trpc.site.getQueryLogs.useQuery({
    page,
    pageSize,
    userId: userId ? parseInt(userId) : undefined,
    contractAddress: contractAddress || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    scoreRange: scoreRange || undefined,
    rating: rating || undefined,
  });

  // 处理筛选
  const handleFilter = () => {
    setPage(1); // 重置到第一页
    refetch();
  };

  // 切换行展开/收起
  const toggleRow = (id: number) => {
    setExpandedRows(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  // 处理重置筛选
  const handleReset = () => {
    setUserId("");
    setContractAddress("");
    setStartDate("");
    setEndDate("");
    setScoreRange("");
    setRating("");
    setPage(1);
  };

  // 导出CSV
  const handleExportCSV = () => {
    if (!data || data.logs.length === 0) {
      toast({
        title: "导出失败",
        description: "没有数据可导出",
        variant: "destructive",
      });
      return;
    }

    // 构建CSV内容
    const headers = ["ID", "用户ID", "代币地址", "代币名称", "代币符号", "评分", "评级", "查询时间"];
    const rows = data.logs.map(log => [
      log.id,
      log.userId || "未登录",
      log.contractAddress,
      log.tokenName || "-",
      log.tokenSymbol || "-",
      log.finalScore || "-",
      log.rating || "-",
      new Date(log.createdAt).toLocaleString("zh-CN"),
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(",")),
    ].join("\n");

    // 创建下载链接
    const blob = new Blob(["\ufeff" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `query_logs_${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    toast({
      title: "导出成功",
      description: `已导出 ${data.logs.length} 条记录`,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">查询记录</h2>
        <p className="text-muted-foreground">
          查看用户的代币查询历史，支持筛选和导出
        </p>
      </div>

      {/* 筛选器 */}
      <Card>
        <CardHeader>
          <CardTitle>筛选条件</CardTitle>
          <CardDescription>根据用户、代币、时间筛选查询记录</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="userId">用户ID</Label>
              <Input
                id="userId"
                type="number"
                placeholder="输入用户ID"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contractAddress">代币地址</Label>
              <Input
                id="contractAddress"
                placeholder="输入合约地址"
                value={contractAddress}
                onChange={(e) => setContractAddress(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="startDate">开始日期</Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endDate">结束日期</Label>
              <Input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="scoreRange">评分范围</Label>
              <select
                id="scoreRange"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                value={scoreRange}
                onChange={(e) => setScoreRange(e.target.value as any)}
              >
                <option value="">全部</option>
                <option value="0-20">0-20分（大凶）</option>
                <option value="20-40">20-40分（凶）</option>
                <option value="40-60">40-60分（中平）</option>
                <option value="60-80">60-80分（吉）</option>
                <option value="80-100">80-100分（大吉）</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="rating">评级</Label>
              <select
                id="rating"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                value={rating}
                onChange={(e) => setRating(e.target.value as any)}
              >
                <option value="">全部</option>
                <option value="大凶">大凶</option>
                <option value="凶">凶</option>
                <option value="中平">中平</option>
                <option value="吉">吉</option>
                <option value="大吉">大吉</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <Button onClick={handleFilter}>
              <Search className="w-4 h-4 mr-2" />
              筛选
            </Button>
            <Button variant="outline" onClick={handleReset}>
              重置
            </Button>
            <Button variant="outline" onClick={handleExportCSV} disabled={!data || data.logs.length === 0}>
              <Download className="w-4 h-4 mr-2" />
              导出CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 查询记录表格 */}
      <Card>
        <CardHeader>
          <CardTitle>查询历史</CardTitle>
          <CardDescription>
            {data ? `共 ${data.total} 条记录，当前第 ${data.page}/${data.totalPages} 页` : "加载中..."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          ) : data && data.logs.length > 0 ? (
            <>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>用户ID</TableHead>
                      <TableHead>代币地址</TableHead>
                      <TableHead>代币名称</TableHead>
                      <TableHead>代币符号</TableHead>
                      <TableHead>评分</TableHead>
                      <TableHead>评级</TableHead>
                      <TableHead>查询时间</TableHead>
                      <TableHead className="w-12"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.logs.map((log) => (
                      <>
                      <TableRow 
                        key={log.id} 
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => toggleRow(log.id)}
                      >
                        <TableCell>{log.id}</TableCell>
                        <TableCell>{log.userId || "未登录"}</TableCell>
                        <TableCell className="font-mono text-xs">
                          {log.contractAddress.slice(0, 6)}...{log.contractAddress.slice(-4)}
                        </TableCell>
                        <TableCell>{log.tokenName || "-"}</TableCell>
                        <TableCell>{log.tokenSymbol || "-"}</TableCell>
                        <TableCell>
                          <span className={`font-semibold ${
                            (log.finalScore || 0) >= 80 ? "text-green-600" :
                            (log.finalScore || 0) >= 60 ? "text-green-500" :
                            (log.finalScore || 0) >= 40 ? "text-yellow-500" :
                            (log.finalScore || 0) >= 20 ? "text-orange-500" :
                            "text-red-500"
                          }`}>
                            {log.finalScore || "-"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            log.rating === "大吉" ? "bg-green-100 text-green-800" :
                            log.rating === "吉" ? "bg-green-50 text-green-700" :
                            log.rating === "中平" ? "bg-yellow-100 text-yellow-800" :
                            log.rating === "凶" ? "bg-orange-100 text-orange-800" :
                            "bg-red-100 text-red-800"
                          }`}>
                            {log.rating || "-"}
                          </span>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(log.createdAt).toLocaleString("zh-CN")}
                        </TableCell>
                        <TableCell>
                          {expandedRows.has(log.id) ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </TableCell>
                      </TableRow>
                      {/* 展开的详情行 */}
                      {expandedRows.has(log.id) && (
                        <TableRow>
                          <TableCell colSpan={9} className="bg-muted/30 p-6">
                            <DivinationReportDetail reportData={log.reportData} />
                          </TableCell>
                        </TableRow>
                      )}
                      </>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* 分页控件 */}
              <div className="flex items-center justify-between mt-4">
                <div className="text-sm text-muted-foreground">
                  显示 {(page - 1) * pageSize + 1} - {Math.min(page * pageSize, data.total)} 条，共 {data.total} 条
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    上一页
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.min(data.totalPages, p + 1))}
                    disabled={page === data.totalPages}
                  >
                    下一页
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              暂无查询记录
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
