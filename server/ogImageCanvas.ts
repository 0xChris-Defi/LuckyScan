import { createCanvas, loadImage, GlobalFonts } from "@napi-rs/canvas";
import { join } from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";
import { getDivinationCache } from "./db";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 注册中文字体
GlobalFonts.registerFromPath(join(__dirname, "../fonts/DroidSansFallbackFull.ttf"), "Droid Sans Fallback");

export async function generateOGImage(ca: string): Promise<Buffer> {
  // 从数据库获取数据
  const data = await getDivinationCache(ca);
  if (!data) {
    throw new Error("未找到该代币的占卜数据");
  }

  // 解析 reportData
  const reportData = typeof data.reportData === "string" 
    ? JSON.parse(data.reportData) 
    : data.reportData;

  // 创建 Canvas
  const width = 1200;
  const height = 630;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  // 背景色
  ctx.fillStyle = "#0a0a0a";
  ctx.fillRect(0, 0, width, height);

  // 设置字体
  ctx.font = "bold 32px 'Droid Sans Fallback'";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";

  // 左侧：代币信息
  const leftX = 40;
  let y = 40;

  // 代币符号
  ctx.font = "bold 48px 'Droid Sans Fallback'";
  ctx.fillText(data.tokenSymbol || "UNKNOWN", leftX, y);
  y += 60;

  // 代币名称
  ctx.font = "24px 'Droid Sans Fallback'";
  ctx.fillStyle = "#9ca3af";
  ctx.fillText(data.tokenName || "Unknown Token", leftX, y);
  y += 80;

  // 综合评分圆环
  const circleX = leftX + 100;
  const circleY = y + 100;
  const radius = 80;
  
  // 绘制背景圆环
  ctx.beginPath();
  ctx.arc(circleX, circleY, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "#1f2937";
  ctx.lineWidth = 16;
  ctx.stroke();

  // 绘制进度圆环（根据评级选择颜色）
  const score = Math.round(data.finalScore || 0);
  const level = data.rating || "中平";
  let color = "#fbbf24"; // 默认黄色（中平）
  if (level === "大吉" || level === "吉") color = "#10b981"; // 绿色
  else if (level === "凶") color = "#f97316"; // 橙色
  else if (level === "大凶") color = "#ef4444"; // 红色

  const progress = score / 100;
  ctx.beginPath();
  ctx.arc(circleX, circleY, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
  ctx.strokeStyle = color;
  ctx.lineWidth = 16;
  ctx.stroke();

  // 综合评分文字
  ctx.font = "bold 56px 'Droid Sans Fallback'";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.fillText(score.toString(), circleX, circleY - 20);

  // 评级文字
  ctx.font = "24px 'Droid Sans Fallback'";
  ctx.fillStyle = color;
  ctx.fillText(level, circleX, circleY + 40);

  // 右侧：六爻、梅花、塔罗、骰子
  const rightX = 500;
  let rightY = 40;

  // 六爻卦象
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 20px 'Droid Sans Fallback'";
  ctx.textAlign = "left";
  ctx.fillText("🔮 六爻卦象", rightX, rightY);
  rightY += 40;

  // 绘制本卦和变卦
  const drawHexagram = (x: number, y: number, name: string, lines: string[]) => {
    ctx.font = "16px 'Droid Sans Fallback'";
    ctx.fillStyle = "#10b981";
    ctx.fillText(name, x, y);
    
    const lineY = y + 30;
    for (let i = 0; i < 6; i++) {
      const isYang = lines[5 - i] === "yang";
      ctx.fillStyle = isYang ? "#fbbf24" : "#9ca3af";
      if (isYang) {
        ctx.fillRect(x, lineY + i * 18, 80, 10);
      } else {
        ctx.fillRect(x, lineY + i * 18, 35, 10);
        ctx.fillRect(x + 45, lineY + i * 18, 35, 10);
      }
    }
  };

  const liuyaoOriginalLines = reportData.liuyao?.original?.lines || Array(6).fill("yin");
  const liuyaoChangedLines = reportData.liuyao?.changed?.lines || Array(6).fill("yin");
  drawHexagram(rightX, rightY, reportData.liuyao?.original?.name || "未知", liuyaoOriginalLines);
  drawHexagram(rightX + 120, rightY, reportData.liuyao?.changed?.name || "未知", liuyaoChangedLines);
  rightY += 160;

  // 梅花易数
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 20px 'Droid Sans Fallback'";
  ctx.fillText("🌸 梅花易数", rightX, rightY);
  rightY += 40;

  // 简化显示：只显示本卦和变卦名称
  ctx.font = "16px 'Droid Sans Fallback'";
  ctx.fillStyle = "#9ca3af";
  ctx.fillText(`本卦: ${reportData.meihua?.original?.name || "未知"}`, rightX, rightY);
  ctx.fillText(`变卦: ${reportData.meihua?.changed?.name || "未知"}`, rightX + 200, rightY);
  rightY += 60;

  // 塔罗牌
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 20px 'Droid Sans Fallback'";
  ctx.fillText("🎴 塔罗牌", rightX, rightY);
  rightY += 40;

  const tarotCards = reportData.tarot?.cards || [];
  for (let i = 0; i < Math.min(3, tarotCards.length); i++) {
    const card = tarotCards[i];
    ctx.font = "16px 'Droid Sans Fallback'";
    ctx.fillStyle = "#9ca3af";
    const position = card.position === "upright" ? "正位" : "逆位";
    ctx.fillText(`${card.name_zh || card.name || "未知"} (${position})`, rightX + i * 200, rightY);
  }
  rightY += 60;

  // 占星骰子
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 20px 'Droid Sans Fallback'";
  ctx.fillText("🎲 占星骰子", rightX, rightY);
  rightY += 40;

  ctx.font = "16px 'Droid Sans Fallback'";
  ctx.fillStyle = "#9ca3af";
  ctx.fillText(`行星: ${reportData.dice?.planet?.name_zh || "未知"}`, rightX, rightY);
  ctx.fillText(`星座: ${reportData.dice?.zodiac?.name_zh || "未知"}`, rightX + 150, rightY);
  ctx.fillText(`宫位: ${reportData.dice?.house?.name_zh || "未知"}`, rightX + 300, rightY);

  // 返回 PNG Buffer
  return canvas.toBuffer("image/png");
}
