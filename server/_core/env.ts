// Validate required environment variables in production
if (process.env.NODE_ENV === "production") {
  const requiredEnvVars = [
    'DATABASE_URL',
    'JWT_SECRET',
    'SESSION_SECRET',
  ];
  
  const missing = requiredEnvVars.filter(key => !process.env[key]);
  if (missing.length > 0) {
    console.error(`❌ Missing required environment variables in production: ${missing.join(', ')}`);
    console.error('Please set these variables before starting the application.');
    process.exit(1);
  }
  
  // Check for insecure default values
  if (process.env.SESSION_SECRET?.includes('change-in-production')) {
    console.error('❌ Insecure SESSION_SECRET detected! Please use a strong random secret.');
    process.exit(1);
  }
}

export const ENV = {
  appId: process.env.VITE_APP_ID ?? "",
  cookieSecret: process.env.JWT_SECRET ?? "",
  databaseUrl: process.env.DATABASE_URL ?? "",
  oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction: process.env.NODE_ENV === "production",
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? "",
  aveApiKey: process.env.AVE_API_KEY ?? "",
};
