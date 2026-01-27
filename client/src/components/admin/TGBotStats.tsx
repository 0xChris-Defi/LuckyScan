import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, UsersRound, MessageSquare, TrendingUp } from "lucide-react";
import { format } from "date-fns";
import { zhCN } from "date-fns/locale";

/**
 * TG Bot统计页面
 * 展示Bot粉丝数量、群组数量、用户列表等统计数据
 */
export default function TGBotStats() {
  const { data: stats, isLoading: statsLoading } = trpc.tgBot.getStats.useQuery();
  const { data: recentUsers, isLoading: usersLoading } = trpc.tgBot.getRecentUsers.useQuery();
  const { data: groups, isLoading: groupsLoading } = trpc.tgBot.getGroups.useQuery();
  const { data: topUsers, isLoading: topUsersLoading } = trpc.tgBot.getTopUsers.useQuery();

  if (statsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Telegram Bot 统计</h1>
        <p className="text-muted-foreground mt-2">查看Bot的粉丝数量、群组数量和用户互动数据</p>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">总粉丝数</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalUsers || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              所有与Bot互动的用户
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">活跃粉丝</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.activeUsers || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              最近7天有互动
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">总群组数</CardTitle>
            <UsersRound className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalGroups || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Bot加入的所有群组
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">活跃群组</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.activeGroups || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Bot仍在的群组
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 最近用户列表 */}
      <Card>
        <CardHeader>
          <CardTitle>最近互动用户</CardTitle>
          <CardDescription>
            最近与Bot互动的10位用户。
            <span className="text-xs block mt-1">
              💬 互动次数：所有消息 | 
              ✅ 有效互动：Bot响应的消息 | 
              🔍 查询次数：CA地址分析请求
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          {usersLoading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            </div>
          ) : recentUsers && recentUsers.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>用户名</TableHead>
                  <TableHead>名字</TableHead>
                  <TableHead>互动次数</TableHead>
                  <TableHead>有效互动</TableHead>
                  <TableHead>查询次数</TableHead>
                  <TableHead>最后互动时间</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">
                      {user.username ? `@${user.username}` : "-"}
                    </TableCell>
                    <TableCell>
                      {[user.firstName, user.lastName].filter(Boolean).join(" ") || "-"}
                    </TableCell>
                    <TableCell>
                      <span className="text-muted-foreground">{user.interactionCount}</span>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium text-primary">{user.effectiveInteractionCount || 0}</span>
                    </TableCell>
                    <TableCell>
                      <span className="font-semibold text-green-600">{user.queryCount || 0}</span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(user.lastInteractionAt), "yyyy-MM-dd HH:mm", { locale: zhCN })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              暂无用户数据
            </div>
          )}
        </CardContent>
      </Card>

      {/* 互动排行榜 */}
      <Card>
        <CardHeader>
          <CardTitle>互动排行榜</CardTitle>
          <CardDescription>互动次数最多的10位用户</CardDescription>
        </CardHeader>
        <CardContent>
          {topUsersLoading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            </div>
          ) : topUsers && topUsers.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">排名</TableHead>
                  <TableHead>用户名</TableHead>
                  <TableHead>名字</TableHead>
                  <TableHead>互动次数</TableHead>
                  <TableHead>有效互动</TableHead>
                  <TableHead>查询次数</TableHead>
                  <TableHead>首次互动</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topUsers.map((user, index) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-bold">#{index + 1}</TableCell>
                    <TableCell className="font-medium">
                      {user.username ? `@${user.username}` : "-"}
                    </TableCell>
                    <TableCell>
                      {[user.firstName, user.lastName].filter(Boolean).join(" ") || "-"}
                    </TableCell>
                    <TableCell>
                      <span className="text-muted-foreground">{user.interactionCount}</span>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium text-primary">{user.effectiveInteractionCount || 0}</span>
                    </TableCell>
                    <TableCell>
                      <span className="font-semibold text-green-600">{user.queryCount || 0}</span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(user.firstInteractionAt), "yyyy-MM-dd", { locale: zhCN })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              暂无用户数据
            </div>
          )}
        </CardContent>
      </Card>

      {/* 群组列表 */}
      <Card>
        <CardHeader>
          <CardTitle>群组列表</CardTitle>
          <CardDescription>Bot加入的所有Telegram群组</CardDescription>
        </CardHeader>
        <CardContent>
          {groupsLoading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            </div>
          ) : groups && groups.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>群组名称</TableHead>
                  <TableHead>类型</TableHead>
                  <TableHead>用户名</TableHead>
                  <TableHead>成员数</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>加入时间</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {groups.map((group) => (
                  <TableRow key={group.id}>
                    <TableCell className="font-medium">{group.title || "-"}</TableCell>
                    <TableCell>
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-secondary">
                        {group.groupType || "group"}
                      </span>
                    </TableCell>
                    <TableCell>
                      {group.username ? `@${group.username}` : "-"}
                    </TableCell>
                    <TableCell>{group.memberCount || "-"}</TableCell>
                    <TableCell>
                      {group.isActive ? (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-500/10 text-green-500">
                          活跃
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-500/10 text-gray-500">
                          已退出
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(group.joinedAt), "yyyy-MM-dd", { locale: zhCN })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              暂无群组数据
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
