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
    // 设置视口大小（适合移动端查看）
    await page.setViewport({
      width: 800,
      height: 1200,
      deviceScaleFactor: 2, // 高清截图
    });
    
    // 访问报告页面
    const reportUrl = `http://localhost:3000/report/${ca}`;
    console.log(`[Screenshot] Navigating to ${reportUrl}`);
    
    await page.goto(reportUrl, {
      waitUntil: 'networkidle2',
      timeout: 30000,
    });
    
    // 等待报告内容加载完成
    await page.waitForSelector('.report-container', { timeout: 10000 }).catch(() => {
      console.warn('[Screenshot] Report container not found, continuing anyway');
    });
    
    // 额外等待确保所有内容渲染完成
    await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 2000)));
    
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
