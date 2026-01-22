import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { History, Star, Settings, LogOut, User, Check, X as XIcon } from "lucide-react";
import { useLocation } from "wouter";
import { useDisconnect } from "wagmi";
import { toast } from "sonner";

export function UserProfileButton() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const { disconnect } = useDisconnect();
  const utils = trpc.useUtils();
  
  // 获取OAuth绑定账号
  const { data: oauthAccounts = [] } = trpc.auth.getOAuthAccounts.useQuery(undefined, {
    enabled: !!user,
  });

  if (!user) return null;

  // 获取显示名称
  const displayName = user.displayName || 
    (user.walletAddress ? `${user.walletAddress.slice(0, 6)}...${user.walletAddress.slice(-4)}` : "用户");
  
  // 获取头像URL（优先OAuth头像）
  const avatarUrl = oauthAccounts.find(acc => acc.avatarUrl)?.avatarUrl;
  
  // 获取邮箱
  const email = user.email || oauthAccounts.find(acc => acc.email)?.email;

  // 检查是否绑定了特定OAuth
  const hasGoogle = oauthAccounts.some(acc => acc.provider === "google");
  const hasTwitter = oauthAccounts.some(acc => acc.provider === "twitter");
  const hasWallet = !!user.walletAddress;

  const handleLogout = async () => {
    try {
      // 如果是钱包登录，先断开钱包连接
      if (hasWallet && !hasGoogle && !hasTwitter) {
        disconnect();
      }
      // 调用登出API
      await logout();
      
      // 无刷新更新用户状态
      await utils.auth.me.invalidate();
      
      // 显示成功提示
      toast.success("已登出，期待下次相遇！");
      
      // 跳转到首页
      setLocation("/");
    } catch (error) {
      console.error("[UserProfileButton] Logout failed:", error);
      toast.error("登出失败，请重试");
    }
  };

  // 生成头像fallback（用户名首字母）
  const avatarFallback = displayName.charAt(0).toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="gap-2 h-10">
          <Avatar className="w-6 h-6">
            <AvatarImage src={avatarUrl || undefined} alt={displayName} />
            <AvatarFallback className="text-xs">{avatarFallback}</AvatarFallback>
          </Avatar>
          <span className="hidden sm:inline max-w-[120px] truncate">{displayName}</span>
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align="end" className="w-72">
        {/* 用户信息区域 */}
        <DropdownMenuLabel>
          <div className="flex items-center gap-3 py-2">
            <Avatar className="w-12 h-12">
              <AvatarImage src={avatarUrl || undefined} alt={displayName} />
              <AvatarFallback>{avatarFallback}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="font-semibold truncate">{displayName}</div>
              {email && (
                <div className="text-xs text-muted-foreground truncate">{email}</div>
              )}
              <div className="text-xs text-muted-foreground mt-1">
                {user.loginMethod === "wallet" && "钱包登录"}
                {user.loginMethod === "google" && "Google登录"}
                {user.loginMethod === "twitter" && "X登录"}
              </div>
            </div>
          </div>
        </DropdownMenuLabel>
        
        <DropdownMenuSeparator />
        
        {/* 快捷导航 */}
        <DropdownMenuItem onClick={() => setLocation("/history")}>
          <History className="w-4 h-4 mr-2" />
          历史记录
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setLocation("/favorites")}>
          <Star className="w-4 h-4 mr-2" />
          我的收藏
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setLocation("/settings")}>
          <Settings className="w-4 h-4 mr-2" />
          账号设置
        </DropdownMenuItem>
        
        <DropdownMenuSeparator />
        
        {/* 已绑定账号 */}
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          已绑定账号
        </DropdownMenuLabel>
        
        <div className="px-2 py-1 space-y-1">
          {/* 钱包绑定状态 */}
          <div className="flex items-center gap-2 text-sm py-1">
            {hasWallet ? (
              <Check className="w-4 h-4 text-green-500" />
            ) : (
              <XIcon className="w-4 h-4 text-muted-foreground" />
            )}
            <span className="flex-1">钱包</span>
            {hasWallet && user.walletAddress && (
              <span className="text-xs text-muted-foreground">
                {user.walletAddress.slice(0, 6)}...{user.walletAddress.slice(-4)}
              </span>
            )}
          </div>
          
          {/* Google绑定状态 */}
          <div className="flex items-center gap-2 text-sm py-1">
            {hasGoogle ? (
              <Check className="w-4 h-4 text-green-500" />
            ) : (
              <XIcon className="w-4 h-4 text-muted-foreground" />
            )}
            <span className="flex-1">Google</span>
            {hasGoogle && oauthAccounts.find(acc => acc.provider === "google")?.email && (
              <span className="text-xs text-muted-foreground truncate max-w-[120px]">
                {oauthAccounts.find(acc => acc.provider === "google")?.email}
              </span>
            )}
            {!hasGoogle && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-xs"
                onClick={() => window.location.href = "/auth/google"}
              >
                绑定
              </Button>
            )}
          </div>
          
          {/* X绑定状态 */}
          <div className="flex items-center gap-2 text-sm py-1">
            {hasTwitter ? (
              <Check className="w-4 h-4 text-green-500" />
            ) : (
              <XIcon className="w-4 h-4 text-muted-foreground" />
            )}
            <span className="flex-1">X (Twitter)</span>
            {hasTwitter && oauthAccounts.find(acc => acc.provider === "twitter")?.name && (
              <span className="text-xs text-muted-foreground truncate max-w-[120px]">
                {oauthAccounts.find(acc => acc.provider === "twitter")?.name}
              </span>
            )}
            {!hasTwitter && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-xs"
                onClick={() => window.location.href = "/auth/twitter"}
              >
                绑定
              </Button>
            )}
          </div>
        </div>
        
        <DropdownMenuSeparator />
        
        {/* 登出按钮 */}
        <DropdownMenuItem onClick={handleLogout} className="text-red-600">
          <LogOut className="w-4 h-4 mr-2" />
          登出
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
