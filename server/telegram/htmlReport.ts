import fs from 'fs/promises';
import path from 'path';
import { tmpdir } from 'os';

/**
 * 生成HTML报告文件
 * @param ca 合约地址
 * @param reportUrl 报告页面URL
 * @returns HTML文件路径
 */
export async function generateHtmlReport(ca: string, reportUrl: string): Promise<string> {
  console.log(`[HTML Report] Generating HTML report for ${ca}`);
  
  const htmlContent = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="refresh" content="0;url=${reportUrl}">
  <title>LuckyScan 分析报告 - ${ca.slice(0, 8)}...</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      margin: 0;
      padding: 20px;
      text-align: center;
    }
    .container {
      max-width: 600px;
      background: rgba(255, 255, 255, 0.1);
      backdrop-filter: blur(10px);
      border-radius: 20px;
      padding: 40px;
      box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.37);
    }
    h1 {
      font-size: 2.5em;
      margin-bottom: 20px;
      text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
    }
    .icon {
      font-size: 4em;
      margin-bottom: 20px;
    }
    .address {
      background: rgba(255, 255, 255, 0.2);
      padding: 15px;
      border-radius: 10px;
      word-break: break-all;
      margin: 20px 0;
      font-family: 'Courier New', monospace;
    }
    .button {
      display: inline-block;
      background: white;
      color: #667eea;
      padding: 15px 30px;
      border-radius: 10px;
      text-decoration: none;
      font-weight: bold;
      margin-top: 20px;
      transition: transform 0.2s;
    }
    .button:hover {
      transform: scale(1.05);
    }
    .loading {
      margin-top: 20px;
      font-size: 0.9em;
      opacity: 0.8;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="icon">🔮</div>
    <h1>LuckyScan 分析报告</h1>
    <div class="address">${ca}</div>
    <p>正在跳转到完整报告...</p>
    <a href="${reportUrl}" class="button">点击查看完整报告</a>
    <div class="loading">如果没有自动跳转，请点击上方按钮</div>
  </div>
</body>
</html>`;

  // 创建临时文件
  const tempDir = tmpdir();
  const filename = `luckyscan-report-${ca.slice(0, 8)}-${Date.now()}.html`;
  const filepath = path.join(tempDir, filename);
  
  await fs.writeFile(filepath, htmlContent, 'utf-8');
  console.log(`[HTML Report] HTML report generated at ${filepath}`);
  
  return filepath;
}

/**
 * 清理临时HTML文件
 * @param filepath 文件路径
 */
export async function cleanupHtmlReport(filepath: string): Promise<void> {
  try {
    await fs.unlink(filepath);
    console.log(`[HTML Report] Cleaned up temporary file: ${filepath}`);
  } catch (error) {
    console.error(`[HTML Report] Failed to cleanup file ${filepath}:`, error);
  }
}
