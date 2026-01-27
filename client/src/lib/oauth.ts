/**
 * OAuth登录辅助函数
 * 支持Google、X(Twitter)、Telegram第三方登录
 */

// 强制使用正确的Manus OAuth Portal URL
// 注意：即使环境变量配置错误，也使用正确的URL
const OAUTH_PORTAL_URL = "https://portal.manus.im";
const APP_ID = import.meta.env.VITE_APP_ID;

// 只保留3个OAuth提供商
export type OAuthProvider = "google" | "twitter" | "telegram";

/**
 * 获取OAuth登录URL
 * @param provider 登录提供商
 * @param redirectUri 登录成功后的回调地址（可选，默认为当前页面）
 * @returns OAuth登录URL
 */
export function getOAuthLoginUrl(provider: OAuthProvider, redirectUri?: string): string {
  if (!APP_ID) {
    console.error("[OAuth] VITE_APP_ID is not configured");
    return "#";
  }

  const currentUrl = redirectUri || window.location.href;
  const state = btoa(currentUrl); // Base64编码当前URL作为state

  const params = new URLSearchParams({
    client_id: APP_ID,
    redirect_uri: `${window.location.origin}/api/oauth/callback`,
    response_type: "code",
    state,
    scope: getScope(provider),
  });

  return `${OAUTH_PORTAL_URL}/oauth/${provider}?${params.toString()}`;
}

/**
 * 获取OAuth scope
 */
function getScope(provider: OAuthProvider): string {
  switch (provider) {
    case "google":
      return "openid profile email";
    case "twitter":
      return "users.read tweet.read";
    case "telegram":
      return "user:read";
  }
}

/**
 * 直接跳转到OAuth登录页面
 */
export function redirectToOAuthLogin(provider: OAuthProvider, redirectUri?: string): void {
  const loginUrl = getOAuthLoginUrl(provider, redirectUri);
  console.log("[OAuth] Redirecting to:", loginUrl);
  console.log("[OAuth] OAUTH_PORTAL_URL:", OAUTH_PORTAL_URL);
  console.log("[OAuth] APP_ID:", APP_ID);
  window.location.href = loginUrl;
}
