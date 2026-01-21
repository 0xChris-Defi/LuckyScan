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

// 五行颜色映射
function getWuxingColor(wuxing: string): string {
  const colors: Record<string, string> = {
    "金": "#fbbf24", // amber-400
    "木": "#4ade80", // green-400
    "水": "#60a5fa", // blue-400
    "火": "#f87171", // red-400
    "土": "#ca8a04", // yellow-600
  };
  return colors[wuxing] || "#ffffff";
}

// 六神颜色映射
function getLiushenColor(liushen: string): string {
  const colors: Record<string, string> = {
    "青龙": "#4ade80",
    "朱雀": "#f87171",
    "勾陈": "#ca8a04",
    "腾蛇": "#a855f7",
    "白虎": "#ffffff",
    "玄武": "#3b82f6",
  };
  return colors[liushen] || "rgba(255,255,255,0.6)";
}

// 生成HTML页面内容
function generateReportHTML(data: any): string {
  const { token_info, liuyao, meihua, tarot, dice, scores } = data;
  
  // 生成六爻HTML
  const liuyaoHTML = `
    <div class="liuyao-header">
      <div class="gua-name">
        <span>${liuyao.bengua.name}</span>
        <span class="gua-trigram">(${liuyao.bengua.trigram || "兑"})</span>
      </div>
      ${liuyao.biangua ? `
        <div class="gua-name">
          <span>${liuyao.biangua.name}</span>
          <span class="gua-trigram">(${liuyao.biangua.trigram || "坎"})</span>
        </div>
      ` : ''}
    </div>
    <div class="liuyao-lines">
      ${liuyao.bengua.lines.map((line: any, i: number) => `
        <div class="yao-line-row">
          <!-- 本卦左侧信息 -->
          <div class="yao-info-left">
            <span class="yao-position" style="color: ${['初', '二', '三'].includes(line.position) ? '#f87171' : '#60a5fa'}">${line.position}</span>
            <span class="yao-liushen" style="color: ${getLiushenColor(line.liushen || '')}">${line.liushen || ''}</span>
            <span class="yao-liuqin">${line.liuqin}</span>
            <span class="yao-dizhi" style="color: ${getWuxingColor(line.wuxing)}">${line.dizhi}${line.wuxing}</span>
          </div>
          <!-- 本卦爻象 -->
          <div class="yao-line-center">
            <div class="yao-line ${line.type === '阳' ? 'yang' : 'yin'} ${line.moving ? 'moving' : ''}"></div>
            <span class="yao-marker">${line.marker || ''}</span>
            <span class="yao-moving">${line.moving ? '○' : ''}</span>
          </div>
          <!-- 变卦爻象和信息 -->
          ${liuyao.biangua ? `
            <div class="yao-line-center">
              <div class="yao-line ${liuyao.biangua.lines[i].type === '阳' ? 'yang' : 'yin'}"></div>
              <span class="yao-moving">${line.moving ? '○' : ''}</span>
            </div>
            <div class="yao-info-right">
              <span class="yao-dizhi" style="color: ${getWuxingColor(liuyao.biangua.lines[i].wuxing)}">${liuyao.biangua.lines[i].dizhi}${liuyao.biangua.lines[i].wuxing}</span>
              <span class="yao-liuqin">${liuyao.biangua.lines[i].liuqin}</span>
            </div>
          ` : ''}
        </div>
      `).join('')}
    </div>
    <div class="liuyao-footer">
      <span>本卦</span>
      ${liuyao.biangua ? '<span>变卦</span>' : ''}
    </div>
  `;

  // 生成梅花易数HTML
  const meihuaHTML = `
    <div class="meihua-guas">
      <div class="meihua-gua">
        <div class="meihua-gua-name">${meihua.bengua.name}</div>
        <div class="meihua-gua-trigrams">
          <span>${meihua.bengua.upper}</span>
          <span>${meihua.bengua.lower}</span>
        </div>
        <div class="meihua-gua-label">【本卦】</div>
      </div>
      ${meihua.hugua ? `
        <div class="meihua-gua">
          <div class="meihua-gua-name">${meihua.hugua.name}</div>
          <div class="meihua-gua-trigrams">
            <span>${meihua.hugua.upper}</span>
            <span>${meihua.hugua.lower}</span>
          </div>
          <div class="meihua-gua-label">【互卦】</div>
        </div>
      ` : ''}
      ${meihua.biangua ? `
        <div class="meihua-gua">
          <div class="meihua-gua-name">${meihua.biangua.name}</div>
          <div class="meihua-gua-trigrams">
            <span>${meihua.biangua.upper}</span>
            <span>${meihua.biangua.lower}</span>
          </div>
          <div class="meihua-gua-label">【变卦】</div>
        </div>
      ` : ''}
    </div>
    <div class="meihua-relationship">
      <span class="relationship-label">体用关系：</span>
      <span class="relationship-value">${meihua.relationship}</span>
    </div>
  `;

  // 生成塔罗牌HTML
  const tarotHTML = tarot.map((card: any) => `
    <div class="tarot-card-detail">
      <div class="tarot-card-header">
        <span class="tarot-position">${card.position}</span>
        <span class="tarot-name">${card.name_cn}</span>
        <span class="tarot-orientation ${card.orientation === '正位' ? 'upright' : 'reversed'}">${card.orientation}</span>
      </div>
      <div class="tarot-card-meaning">${card.meaning}</div>
    </div>
  `).join('');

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
      padding-bottom: 20px;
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
    .card-score {
      text-align: right;
      margin-top: 12px;
    }
    .card-score-label {
      font-size: 12px;
      color: rgba(255,255,255,0.6);
    }
    .card-score-value {
      font-size: 32px;
      font-weight: bold;
      color: #00ff00;
      margin: 4px 0;
    }
    .card-score-level {
      font-size: 14px;
      color: rgba(255,255,255,0.8);
    }
    
    /* 六爻样式 */
    .liuyao-header {
      display: flex;
      justify-content: space-around;
      margin-bottom: 16px;
    }
    .gua-name {
      text-align: center;
      font-size: 16px;
      font-weight: bold;
      color: #ffffff;
    }
    .gua-trigram {
      font-size: 12px;
      color: rgba(255,255,255,0.4);
      margin-left: 4px;
    }
    .liuyao-lines {
      margin: 16px 0;
    }
    .yao-line-row {
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 8px;
      font-size: 11px;
      gap: 8px;
    }
    .yao-info-left, .yao-info-right {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .yao-position {
      width: 12px;
      font-weight: bold;
    }
    .yao-liushen {
      width: 12px;
      font-size: 10px;
    }
    .yao-liuqin {
      width: 12px;
      color: rgba(255,255,255,0.6);
    }
    .yao-dizhi {
      width: 40px;
      font-size: 10px;
    }
    .yao-line-center {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .yao-line {
      width: 48px;
      height: 6px;
      border-radius: 3px;
      background-color: rgba(255,255,255,0.6);
    }
    .yao-line.yang {
      width: 48px;
    }
    .yao-line.yin {
      width: 20px;
      margin: 0 4px;
    }
    .yao-line.moving {
      background-color: #fbbf24;
      box-shadow: 0 0 6px rgba(251,191,36,0.5);
    }
    .yao-marker {
      width: 16px;
      font-size: 10px;
      color: rgba(255,255,255,0.4);
    }
    .yao-moving {
      width: 16px;
      font-size: 10px;
      color: #fbbf24;
      text-align: center;
    }
    .liuyao-footer {
      display: flex;
      justify-content: space-around;
      margin-top: 12px;
      font-size: 10px;
      color: #00ff00;
    }
    
    /* 梅花易数样式 */
    .meihua-guas {
      display: flex;
      justify-content: space-around;
      margin-bottom: 16px;
    }
    .meihua-gua {
      text-align: center;
    }
    .meihua-gua-name {
      font-size: 18px;
      font-weight: bold;
      color: #ffffff;
      margin-bottom: 8px;
    }
    .meihua-gua-trigrams {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      margin-bottom: 8px;
      font-size: 14px;
      color: rgba(255,255,255,0.6);
    }
    .meihua-gua-label {
      font-size: 11px;
      color: #00ff00;
    }
    .meihua-relationship {
      text-align: center;
      padding: 12px;
      background-color: rgba(255,255,255,0.05);
      border-radius: 8px;
      font-size: 14px;
    }
    .relationship-label {
      color: rgba(255,255,255,0.6);
    }
    .relationship-value {
      color: #ffffff;
      font-weight: bold;
      margin-left: 8px;
    }
    
    /* 塔罗牌样式 */
    .tarot-card-detail {
      padding: 12px;
      background-color: rgba(255,255,255,0.05);
      border-radius: 8px;
      margin-bottom: 12px;
    }
    .tarot-card-header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
    }
    .tarot-position {
      font-size: 11px;
      color: rgba(255,255,255,0.6);
    }
    .tarot-name {
      font-size: 16px;
      font-weight: bold;
      color: #00ff00;
    }
    .tarot-orientation {
      font-size: 12px;
      padding: 2px 8px;
      border-radius: 4px;
    }
    .tarot-orientation.upright {
      background-color: rgba(34,197,94,0.2);
      color: #22c55e;
    }
    .tarot-orientation.reversed {
      background-color: rgba(239,68,68,0.2);
      color: #ef4444;
    }
    .tarot-card-meaning {
      font-size: 12px;
      color: rgba(255,255,255,0.8);
      line-height: 1.6;
    }
    
    /* 占星骰子样式 */
    .dice-detail {
      padding: 16px;
      background-color: rgba(255,255,255,0.05);
      border-radius: 8px;
    }
    .dice-title {
      font-size: 18px;
      font-weight: bold;
      color: #00ff00;
      margin-bottom: 12px;
    }
    .dice-interpretation {
      font-size: 13px;
      color: rgba(255,255,255,0.8);
      line-height: 1.8;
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
      ${liuyaoHTML}
      <div class="card-score">
        <div class="card-score-label">评分</div>
        <div class="card-score-value">${scores.individual_scores.liuyao.score}</div>
        <div class="card-score-level">(${scores.individual_scores.liuyao.level})</div>
      </div>
    </div>
    
    <div class="card">
      <div class="card-title">🌸 梅花易数</div>
      ${meihuaHTML}
      <div class="card-score">
        <div class="card-score-label">评分</div>
        <div class="card-score-value">${scores.individual_scores.meihua.score}</div>
        <div class="card-score-level">(${scores.individual_scores.meihua.level})</div>
      </div>
    </div>
    
    <div class="card">
      <div class="card-title">🃏 塔罗牌</div>
      ${tarotHTML}
      <div class="card-score">
        <div class="card-score-label">评分</div>
        <div class="card-score-value">${scores.individual_scores.tarot.score}</div>
        <div class="card-score-level">(${scores.individual_scores.tarot.level})</div>
      </div>
    </div>
    
    <div class="card">
      <div class="card-title">🎲 占星骰子</div>
      <div class="dice-detail">
        <div class="dice-title">${dice.planet.name_cn} · ${dice.zodiac.name_cn} · ${dice.house.name_cn}</div>
        <div class="dice-interpretation">${dice.interpretation}</div>
      </div>
      <div class="card-score">
        <div class="card-score-label">评分</div>
        <div class="card-score-value">${scores.individual_scores.dice.score}</div>
        <div class="card-score-level">(${scores.individual_scores.dice.level})</div>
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

// 定义tRPC路由
export const screenshotRouter = router({
  generate: publicProcedure
    .input(
      z.object({
        data: z.any(), // DivinationReport类型
      })
    )
    .mutation(async ({ input }) => {
      try {
        console.log("[Screenshot] 开始生成截图");
        const result = await generateReportScreenshot(input.data);
        console.log("[Screenshot] 截图生成成功:", result.url);
        return {
          success: true,
          url: result.url,
          key: result.key,
        };
      } catch (error) {
        console.error("[Screenshot] 截图生成失败:", error);
        return {
          success: false,
          error: error instanceof Error ? error.message : "Unknown error",
        };
      }
    }),
});
