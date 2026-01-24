import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Activity, Clock, CheckCircle2, XCircle, TrendingUp, LineChart as LineChartIcon } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export function WebhookPerformance() {
  const [timeRange, setTimeRange] = useState<'1h' | '24h' | '7d' | '30d'>('24h');

  const { data, isLoading } = trpc.admin.getWebhookPerformance.useQuery({
    timeRange,
  });

  const { data: trendData, isLoading: trendLoading } = trpc.admin.getWebhookTrend.useQuery({
    timeRange,
  });

  const timeRangeLabels = {
    '1h': '最近 1 小时',
    '24h': '最近 24 小时',
    '7d': '最近 7 天',
    '30d': '最近 30 天',
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>性能监控</CardTitle>
            <CardDescription>Webhook 请求性能指标统计</CardDescription>
          </div>
          <Select value={timeRange} onValueChange={(v) => setTimeRange(v as any)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1h">最近 1 小时</SelectItem>
              <SelectItem value="24h">最近 24 小时</SelectItem>
              <SelectItem value="7d">最近 7 天</SelectItem>
              <SelectItem value="30d">最近 30 天</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : !data ? (
          <div className="text-center py-8 text-muted-foreground">
            暂无数据
          </div>
        ) : (
          <div className="space-y-6">
            {/* 请求统计 */}
            <div>
              <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
                <Activity className="h-4 w-4" />
                请求统计
              </h3>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-muted/50 rounded-lg p-4">
                  <div className="text-2xl font-bold">{data.totalRequests}</div>
                  <div className="text-xs text-muted-foreground mt-1">总请求数</div>
                </div>
                <div className="bg-green-500/10 rounded-lg p-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                    <div className="text-2xl font-bold text-green-500">{data.successRequests}</div>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    成功 ({data.successRate}%)
                  </div>
                </div>
                <div className="bg-red-500/10 rounded-lg p-4">
                  <div className="flex items-center gap-2">
                    <XCircle className="h-5 w-5 text-red-500" />
                    <div className="text-2xl font-bold text-red-500">{data.errorRequests}</div>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    错误 ({data.errorRate}%)
                  </div>
                </div>
              </div>
            </div>

            {/* 响应时间 */}
            <div>
              <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
                <Clock className="h-4 w-4" />
                响应时间 (毫秒)
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div className="bg-muted/50 rounded-lg p-4">
                  <div className="text-2xl font-bold">{data.avgResponseTime}ms</div>
                  <div className="text-xs text-muted-foreground mt-1">平均响应时间</div>
                </div>
                <div className="bg-muted/50 rounded-lg p-4">
                  <div className="text-2xl font-bold">{data.p50ResponseTime}ms</div>
                  <div className="text-xs text-muted-foreground mt-1">P50 (中位数)</div>
                </div>
                <div className="bg-muted/50 rounded-lg p-4">
                  <div className="text-2xl font-bold">{data.p95ResponseTime}ms</div>
                  <div className="text-xs text-muted-foreground mt-1">P95</div>
                </div>
                <div className="bg-muted/50 rounded-lg p-4">
                  <div className="text-2xl font-bold">{data.p99ResponseTime}ms</div>
                  <div className="text-xs text-muted-foreground mt-1">P99</div>
                </div>
                <div className="bg-muted/50 rounded-lg p-4">
                  <div className="text-2xl font-bold">{data.minResponseTime}ms</div>
                  <div className="text-xs text-muted-foreground mt-1">最小</div>
                </div>
                <div className="bg-muted/50 rounded-lg p-4">
                  <div className="text-2xl font-bold">{data.maxResponseTime}ms</div>
                  <div className="text-xs text-muted-foreground mt-1">最大</div>
                </div>
              </div>
            </div>

            {/* 性能评估 */}
            <div>
              <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                性能评估
              </h3>
              <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">成功率</span>
                  <span className={`text-sm font-medium ${data.successRate >= 99 ? 'text-green-500' : data.successRate >= 95 ? 'text-yellow-500' : 'text-red-500'}`}>
                    {data.successRate >= 99 ? '优秀' : data.successRate >= 95 ? '良好' : '需要改进'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">平均响应时间</span>
                  <span className={`text-sm font-medium ${data.avgResponseTime < 500 ? 'text-green-500' : data.avgResponseTime < 1000 ? 'text-yellow-500' : 'text-red-500'}`}>
                    {data.avgResponseTime < 500 ? '优秀' : data.avgResponseTime < 1000 ? '良好' : '需要优化'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">P95 响应时间</span>
                  <span className={`text-sm font-medium ${data.p95ResponseTime < 1000 ? 'text-green-500' : data.p95ResponseTime < 2000 ? 'text-yellow-500' : 'text-red-500'}`}>
                    {data.p95ResponseTime < 1000 ? '优秀' : data.p95ResponseTime < 2000 ? '良好' : '需要优化'}
                  </span>
                </div>
              </div>
            </div>

            {/* 响应时间趋势图表 */}
            <div>
              <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
                <LineChartIcon className="h-4 w-4" />
                响应时间趋势
              </h3>
              {trendLoading ? (
                <div className="flex items-center justify-center py-8 bg-muted/50 rounded-lg">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : !trendData || trendData.timestamps.length === 0 ? (
                <div className="text-center py-8 bg-muted/50 rounded-lg text-muted-foreground text-sm">
                  暂无趋势数据
                </div>
              ) : (
                <div className="bg-muted/50 rounded-lg p-4">
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart
                      data={trendData.timestamps.map((time, index) => ({
                        time: trendData.granularity === 'hour' 
                          ? time.substring(11, 16) // 显示 HH:MM
                          : time.substring(5, 10), // 显示 MM-DD
                        avg: trendData.avgResponseTimes[index],
                        p95: trendData.p95ResponseTimes[index],
                        count: trendData.requestCounts[index],
                      }))}
                      margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis 
                        dataKey="time" 
                        className="text-xs"
                        tick={{ fill: 'hsl(var(--muted-foreground))' }}
                      />
                      <YAxis 
                        yAxisId="left"
                        className="text-xs"
                        tick={{ fill: 'hsl(var(--muted-foreground))' }}
                        label={{ value: '响应时间 (ms)', angle: -90, position: 'insideLeft', style: { fill: 'hsl(var(--muted-foreground))' } }}
                      />
                      <YAxis 
                        yAxisId="right"
                        orientation="right"
                        className="text-xs"
                        tick={{ fill: 'hsl(var(--muted-foreground))' }}
                        label={{ value: '请求数', angle: 90, position: 'insideRight', style: { fill: 'hsl(var(--muted-foreground))' } }}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--background))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                        labelStyle={{ color: 'hsl(var(--foreground))' }}
                      />
                      <Legend />
                      <Line 
                        yAxisId="left"
                        type="monotone" 
                        dataKey="avg" 
                        stroke="hsl(var(--primary))" 
                        strokeWidth={2}
                        name="平均响应时间"
                        dot={false}
                      />
                      <Line 
                        yAxisId="left"
                        type="monotone" 
                        dataKey="p95" 
                        stroke="hsl(142 76% 36%)" 
                        strokeWidth={2}
                        name="P95响应时间"
                        dot={false}
                        strokeDasharray="5 5"
                      />
                      <Line 
                        yAxisId="right"
                        type="monotone" 
                        dataKey="count" 
                        stroke="hsl(var(--muted-foreground))" 
                        strokeWidth={1}
                        name="请求数"
                        dot={false}
                        opacity={0.5}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
