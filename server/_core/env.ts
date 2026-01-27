// Validate required environment variables
const requiredEnvVars = [
  'DATABASE_URL',
  'JWT_SECRET',
  'SESSION_SECRET',
];

const missing = requiredEnvVars.filter(key => !process.env[key]);
if (missing.length > 0) {
  console.error(`❌ Missing required environment variables: ${missing.join(', ')}`);
  console.error('Please set these variables before starting the application.');
  process.exit(1);
}

// Check for insecure default values
const insecureDefaults = [
  'luckyscan-oauth-secret-change-in-production',
  'your-random-secret-key-change-in-production',
  'your-jwt-secret-key',
  'change-in-production',
];

if (insecureDefaults.some(def => process.env.SESSION_SECRET?.includes(def))) {
  console.error('❌ Insecure SESSION_SECRET detected! Please use a strong random secret.');
  console.error('Generate a secure secret with: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"');
  process.exit(1);
}

if (insecureDefaults.some(def => process.env.JWT_SECRET?.includes(def))) {
  console.error('❌ Insecure JWT_SECRET detected! Please use a strong random secret.');
  process.exit(1);
}

// Check secret strength (minimum 32 characters)
if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length < 32) {
  console.error('❌ SESSION_SECRET must be at least 32 characters long.');
  process.exit(1);
}

if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
  console.error('❌ JWT_SECRET must be at least 32 characters long.');
  process.exit(1);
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
