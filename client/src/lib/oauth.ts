/**
 * OAuth登录辅助函数
 * 支持Google、X(Twitter)、Telegram等第三方登录
 */

const OAUTH_PORTAL_URL = import.meta.env.VITE_OAUTH_PORTAL_URL || "https://portal.manus.im";
const APP_ID = import.meta.env.VITE_APP_ID;

export type OAuthProvider = "google" | "twitter" | "telegram" | "github" | "microsoft";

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

  // 根据provider构建不同的OAuth URL
  switch (provider) {
    case "google":
      return `${OAUTH_PORTAL_URL}/oauth/google?${params.toString()}`;
    case "twitter":
      return `${OAUTH_PORTAL_URL}/oauth/twitter?${params.toString()}`;
    case "telegram":
      return `${OAUTH_PORTAL_URL}/oauth/telegram?${params.toString()}`;
    case "github":
      return `${OAUTH_PORTAL_URL}/oauth/github?${params.toString()}`;
    case "microsoft":
      return `${OAUTH_PORTAL_URL}/oauth/microsoft?${params.toString()}`;
    default:
      console.error(`[OAuth] Unsupported provider: ${provider}`);
      return "#";
  }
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
    case "github":
      return "read:user user:email";
    case "microsoft":
      return "openid profile email";
    default:
      return "openid profile email";
  }
}

/**
 * 直接跳转到OAuth登录页面
 */
export function redirectToOAuthLogin(provider: OAuthProvider, redirectUri?: string): void {
  const loginUrl = getOAuthLoginUrl(provider, redirectUri);
  window.location.href = loginUrl;
}
