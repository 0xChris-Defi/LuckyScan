/**
 * 截图生成模块
 * 使用Puppeteer在后端生成报告截图
 */

import puppeteer from "puppeteer";
import { storagePut } from "./storage";
import { z } from "zod";
import { publicProcedure, router } from "./_core/trpc";

// 生成随机后缀
function randomSuffix() {
  return Math.random().toString(36).substring(2, 10);
}

// 生成HTML页面内容
function generateReportHTML(data: any): string {
  const { token_info, liuyao, meihua, tarot, dice, scores } = data;
  
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      width: 750px;
      background-color: #0a0a0a;
      color: #ffffff;
      font-family: system-ui, -apple-system, sans-serif;
    }
    .header {
      padding: 32px 24px;
      border-bottom: 1px solid rgba(255,255,255,0.1);
    }
    .header-top {
      display: flex;
      justify-content: space-between;
      margin-bottom: 24px;
    }
    .token-symbol {
      font-size: 36px;
      font-weight: bold;
      color: #00ff00;
      margin-bottom: 8px;
    }
    .token-name {
      font-size: 16px;
      color: rgba(255,255,255,0.6);
    }
    .score-container {
      text-align: right;
    }
    .score-label {
      font-size: 12px;
      color: rgba(255,255,255,0.6);
      margin-bottom: 4px;
    }
    .score-value {
      font-size: 48px;
      font-weight: bold;
      color: #00ff00;
    }
    .score-level {
      font-size: 20px;
      font-weight: bold;
      margin-top: 8px;
    }
    .token-info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .info-card {
      padding: 16px;
      background-color: rgba(255,255,255,0.05);
      border-radius: 8px;
    }
    .info-label {
      font-size: 12px;
      color: rgba(255,255,255,0.6);
      margin-bottom: 4px;
    }
    .info-value {
      font-size: 16px;
      font-weight: bold;
    }
    .section {
      padding: 24px;
    }
    .card {
      padding: 20px;
      background-color: rgba(255,255,255,0.03);
      border-radius: 12px;
      border: 1px solid rgba(255,255,255,0.1);
      margin-bottom: 16px;
    }
    .card-title {
      font-size: 20px;
      font-weight: bold;
      color: #00ff00;
      margin-bottom: 16px;
    }
    .card-content {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .card-main-text {
      font-size: 24px;
      font-weight: bold;
      color: #00ff00;
    }
    .card-sub-text {
      font-size: 14px;
      color: rgba(255,255,255,0.6);
      margin-top: 8px;
    }
    .card-score {
      text-align: right;
    }
    .card-score-label {
      font-size: 12px;
      color: rgba(255,255,255,0.6);
    }
    .card-score-value {
      font-size: 32px;
      font-weight: bold;
      color: #00ff00;
    }
    .card-score-level {
      font-size: 14px;
      color: rgba(255,255,255,0.8);
    }
    .tarot-grid {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 12px;
      margin-bottom: 12px;
    }
    .tarot-card {
      text-align: center;
      padding: 12px;
      background-color: rgba(255,255,255,0.05);
      border-radius: 8px;
    }
    .tarot-position {
      font-size: 11px;
      color: rgba(255,255,255,0.6);
      margin-bottom: 6px;
    }
    .tarot-name {
      font-size: 16px;
      font-weight: bold;
      color: #00ff00;
      margin-bottom: 4px;
    }
    .tarot-orientation {
      font-size: 12px;
      color: rgba(255,255,255,0.6);
    }
    .dice-info {
      flex: 1;
    }
    .dice-title {
      font-size: 18px;
      font-weight: bold;
      color: #00ff00;
      margin-bottom: 8px;
    }
    .dice-text {
      font-size: 12px;
      color: rgba(255,255,255,0.6);
      line-height: 1.5;
    }
    .footer {
      padding: 24px;
      border-top: 1px solid rgba(255,255,255,0.1);
      text-align: center;
    }
    .footer-logo {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin-bottom: 12px;
    }
    .footer-brand {
      font-size: 20px;
      font-weight: bold;
      color: #00ff00;
    }
    .footer-subtitle {
      font-size: 12px;
      color: rgba(255,255,255,0.6);
      margin-bottom: 8px;
    }
    .footer-tagline {
      font-size: 11px;
      color: rgba(255,255,255,0.5);
    }
    .footer-disclaimer {
      font-size: 10px;
      color: rgba(255,255,255,0.4);
      margin-top: 12px;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="header-top">
      <div>
        <div class="token-symbol">${token_info.symbol}</div>
        <div class="token-name">${token_info.name}</div>
      </div>
      <div class="score-container">
        <div class="score-label">综合评分</div>
        <div class="score-value">${scores.total_score}</div>
        <div class="score-level" style="color: ${
          scores.level === "大吉" || scores.level === "吉" ? "#00ff00" :
          scores.level === "中平" ? "#ffff00" :
          scores.level === "凶" ? "#ff9900" : "#ff0000"
        }">${scores.level}</div>
      </div>
    </div>
    <div class="token-info-grid">
      <div class="info-card">
        <div class="info-label">当前价格</div>
        <div class="info-value" style="color: #00ff00">$${token_info.price.toFixed(8)}</div>
      </div>
      <div class="info-card">
        <div class="info-label">24h 涨幅</div>
        <div class="info-value" style="color: ${token_info.price_change_24h > 0 ? "#00ff00" : "#ff0000"}">
          ${token_info.price_change_24h > 0 ? "+" : ""}${token_info.price_change_24h.toFixed(2)}%
        </div>
      </div>
      <div class="info-card">
        <div class="info-label">市值</div>
        <div class="info-value" style="color: #a855f7">$${(token_info.market_cap / 1000000).toFixed(2)}M</div>
      </div>
      <div class="info-card">
        <div class="info-label">流动性</div>
        <div class="info-value" style="color: #06b6d4">$${(token_info.liquidity / 1000).toFixed(2)}K</div>
      </div>
    </div>
  </div>
  
  <div class="section">
    <div class="card">
      <div class="card-title">🔮 六爻排盘</div>
      <div class="card-content">
        <div class="card-main-text">${liuyao.bengua.name}</div>
        <div class="card-score">
          <div class="card-score-label">评分</div>
          <div class="card-score-value">${scores.individual_scores.liuyao.score}</div>
          <div class="card-score-level">(${scores.individual_scores.liuyao.level})</div>
        </div>
      </div>
    </div>
    
    <div class="card">
      <div class="card-title">🌸 梅花易数</div>
      <div class="card-content">
        <div>
          <div class="card-main-text">${meihua.bengua.name}</div>
          <div class="card-sub-text">${meihua.relationship}</div>
        </div>
        <div class="card-score">
          <div class="card-score-label">评分</div>
          <div class="card-score-value">${scores.individual_scores.meihua.score}</div>
          <div class="card-score-level">(${scores.individual_scores.meihua.level})</div>
        </div>
      </div>
    </div>
    
    <div class="card">
      <div class="card-title">🃏 塔罗牌</div>
      <div class="tarot-grid">
        ${tarot.map((card: any) => `
          <div class="tarot-card">
            <div class="tarot-position">${card.position}</div>
            <div class="tarot-name">${card.name_cn}</div>
            <div class="tarot-orientation">${card.orientation}</div>
          </div>
        `).join('')}
      </div>
      <div class="card-score">
        <div class="card-score-label">评分</div>
        <div class="card-score-value">${scores.individual_scores.tarot.score}</div>
        <div class="card-score-level">(${scores.individual_scores.tarot.level})</div>
      </div>
    </div>
    
    <div class="card">
      <div class="card-title">🎲 占星骰子</div>
      <div class="card-content">
        <div class="dice-info">
          <div class="dice-title">${dice.planet.name_cn} · ${dice.zodiac.name_cn} · ${dice.house.name_cn}</div>
          <div class="dice-text">${dice.interpretation.slice(0, 60)}...</div>
        </div>
        <div class="card-score">
          <div class="card-score-label">评分</div>
          <div class="card-score-value">${scores.individual_scores.dice.score}</div>
          <div class="card-score-level">(${scores.individual_scores.dice.level})</div>
        </div>
      </div>
    </div>
  </div>
  
  <div class="footer">
    <div class="footer-logo">
      <span style="font-size: 24px">✨</span>
      <span class="footer-brand">LuckyScan</span>
    </div>
    <div class="footer-subtitle">加密货币玄学分析平台</div>
    <div class="footer-tagline">融合古今智慧 · 分析加密未来</div>
    <div class="footer-disclaimer">⚠️ 本报告仅供参考，不构成投资建议</div>
  </div>
</body>
</html>
  `;
}

// 生成报告截图
async function generateReportScreenshot(data: any): Promise<{ url: string; key: string }> {
  const browser = await puppeteer.launch({
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-accelerated-2d-canvas",
      "--disable-gpu",
    ],
  });

  try {
    const page = await browser.newPage();
    
    // 设置视口大小为800px宽度（留50px边距）
    await page.setViewport({
      width: 800,
      height: 1200,
      deviceScaleFactor: 2, // 2x分辨率
    });

    // 设置HTML内容
    const html = generateReportHTML(data);
    await page.setContent(html, {
      waitUntil: "networkidle0",
    });

    // 等待渲染完成
    await new Promise(resolve => setTimeout(resolve, 1000));

    // 截图
    const screenshot = await page.screenshot({
      type: "png",
      fullPage: true,
    });

    // 上传到S3
    const fileKey = `screenshots/${data.token_info.symbol}-${randomSuffix()}.png`;
    const { url } = await storagePut(fileKey, screenshot, "image/png");

    return { url, key: fileKey };
  } finally {
    await browser.close();
  }
}

export const screenshotRouter = router({
  // 生成报告截图
  generate: publicProcedure
    .input(
      z.object({
        data: z.any(), // 完整的报告数据
      })
    )
    .mutation(async ({ input }) => {
      try {
        const { url, key } = await generateReportScreenshot(input.data);
        return {
          success: true,
          url,
          key,
        };
      } catch (error) {
        console.error("[Screenshot] 生成失败:", error);
        throw new Error("截图生成失败，请稍后重试");
      }
    }),
});
