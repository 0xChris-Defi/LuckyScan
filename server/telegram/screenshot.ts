// @ts-ignore - puppeteer is optional dependency for screenshot feature
import puppeteer from 'puppeteer';
import { existsSync } from 'fs';

let browser: any = null;

// 常见的 Chromium 路径（按优先级排序）
const CHROMIUM_PATHS = [
  // Puppeteer bundled Chromium (如果已安装)
  process.env.PUPPETEER_EXECUTABLE_PATH,
  // 常见的系统 Chromium 路径
  '/usr/bin/chromium-browser',
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/snap/bin/chromium',
  // macOS 路径
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
];

// 查找可用的 Chromium 路径
function findChromiumPath(): string | undefined {
  console.log('[Screenshot] Searching for Chromium executable...');
  console.log('[Screenshot] Environment:', {
    NODE_ENV: process.env.NODE_ENV,
    PUPPETEER_EXECUTABLE_PATH: process.env.PUPPETEER_EXECUTABLE_PATH,
    platform: process.platform,
  });
  
  for (const path of CHROMIUM_PATHS) {
    if (!path) {
      console.log('[Screenshot] Skipping undefined path');
      continue;
    }
    
    console.log(`[Screenshot] Checking path: ${path}`);
    if (existsSync(path)) {
      console.log(`[Screenshot] ✅ Found Chromium at: ${path}`);
      return path;
    } else {
      console.log(`[Screenshot] ❌ Path does not exist: ${path}`);
    }
  }
  
  console.log('[Screenshot] ⚠️ No system Chromium found, will try Puppeteer bundled version');
  return undefined;
}

// 初始化浏览器实例（复用以提高性能）
async function getBrowser() {
  if (!browser) {
    const executablePath = findChromiumPath();
    
    const launchOptions: any = {
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
      ],
    };
    
    // 如果找到系统 Chromium，使用它；否则使用 Puppeteer bundled version
    if (executablePath) {
      launchOptions.executablePath = executablePath;
      console.log(`[Screenshot] Using custom Chromium path: ${executablePath}`);
    } else {
      console.log('[Screenshot] Using Puppeteer bundled Chromium (if available)');
    }
    
    console.log('[Screenshot] Launch options:', JSON.stringify(launchOptions, null, 2));
    
    try {
      browser = await puppeteer.launch(launchOptions);
      console.log('[Screenshot] ✅ Browser launched successfully');
    } catch (error) {
      console.error('[Screenshot] ❌ Failed to launch browser:', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        executablePath,
        launchOptions
      });
      throw error;
    }
  }
  return browser;
}

/**
 * 生成报告页面截图
 * @param ca 合约地址
 * @returns 截图Buffer
 */
export async function generateReportScreenshot(ca: string): Promise<Buffer> {
  console.log(`[Screenshot] Starting screenshot generation for ${ca}`);
  
  const browser = await getBrowser();
  console.log('[Screenshot] Browser instance obtained');
  
  const page = await browser.newPage();
  console.log('[Screenshot] New page created');
  
  try {
    // 设置视口大小（极致高清模式）
    await page.setViewport({
      width: 400,  // 与/screenshot/:ca页面宽度一致
      height: 1200,
      deviceScaleFactor: 6, // 6倍分辨率（超高清，2400px宽度）
    });
    
    // 访问专门的截图页面（与Web前端弹窗内容完全相同）
    const screenshotUrl = `http://localhost:3000/screenshot/${ca}`;
    console.log(`[Screenshot] Navigating to ${screenshotUrl}`);
    const startTime = Date.now();
    
    await page.goto(screenshotUrl, {
      waitUntil: 'networkidle2',
      timeout: 30000,
    });
    
    // 等待内容加载完成（等待白色文字出现）
    await page.waitForSelector('.text-white', { timeout: 10000 });
    
    // 额外等待确保所有内容渲染完成（包括SVG图表）
    await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 1500)));
    
    // 截取整个页面
    const screenshot = await page.screenshot({
      type: 'png',
      fullPage: true,
    });
    
    console.log(`[Screenshot] Screenshot generated for ${ca}`);
    
    console.log(`[Screenshot] Screenshot generated successfully for ${ca}, size: ${screenshot.length} bytes`);
    return screenshot as Buffer;
  } catch (error) {
    console.error('[Screenshot] Error generating screenshot:', {
      ca,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    });
    throw new Error(`Failed to generate screenshot: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    await page.close();
  }
}

// 清理浏览器实例
export async function closeBrowser() {
  if (browser) {
    await browser.close();
    browser = null;
    console.log('[Screenshot] Browser closed');
  }
}

// 进程退出时清理
process.on('exit', () => {
  if (browser) {
    browser.close();
  }
});
