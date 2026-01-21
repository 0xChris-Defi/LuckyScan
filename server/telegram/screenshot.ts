import puppeteer from 'puppeteer';

let browser: any = null;

// 初始化浏览器实例（复用以提高性能）
async function getBrowser() {
  if (!browser) {
    browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
      ],
    });
    console.log('[Screenshot] Browser launched');
  }
  return browser;
}

/**
 * 生成报告页面截图
 * @param ca 合约地址
 * @returns 截图Buffer
 */
export async function generateReportScreenshot(ca: string): Promise<Buffer> {
  const browser = await getBrowser();
  const page = await browser.newPage();
  
  try {
    // 设置视口大小（极致高清模式）
    await page.setViewport({
      width: 400,  // 与/screenshot/:ca页面宽度一致
      height: 1200,
      deviceScaleFactor: 5, // 5倍分辨率（极致高清，2000px宽度）
    });
    
    // 访问专门的截图页面（与Web前端弹窗内容完全相同）
    const screenshotUrl = `http://localhost:3000/screenshot/${ca}`;
    console.log(`[Screenshot] Navigating to ${screenshotUrl}`);
    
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
    
    return screenshot as Buffer;
  } catch (error) {
    console.error('[Screenshot] Error generating screenshot:', error);
    throw new Error('Failed to generate screenshot');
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
