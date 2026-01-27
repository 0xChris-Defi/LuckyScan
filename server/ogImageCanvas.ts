import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { join } from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";
import { getDivinationCache } from "./db";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 注册字体
GlobalFonts.registerFromPath("/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf", "Liberation Sans");
GlobalFonts.registerFromPath("/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf", "Liberation Sans Bold");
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

  // ========== 背景 ==========
  ctx.fillStyle = "#0a0a0a";
  ctx.fillRect(0, 0, width, height);

  // ========== 计算分数和评级 ==========
  const liuyaoScore = Math.round(reportData.liuyao?.score || 0);
  const meihuaScore = Math.round(reportData.meihua?.score || 0);
  const tarotScore = Math.round(reportData.tarot?.score || 0);
  const diceScore = Math.round(reportData.dice?.score || 0);

  const totalScore = Math.round(
    liuyaoScore * 0.35 + meihuaScore * 0.25 + tarotScore * 0.2 + diceScore * 0.2
  );

  // 评级函数
  const getRating = (score: number): string => {
    if (score >= 80) return "大吉";
    if (score >= 60) return "吉";
    if (score >= 40) return "中平";
    if (score >= 20) return "凶";
    return "大凶";
  };

  // 颜色函数
  const getColor = (score: number): string => {
    if (score >= 60) return "#10b981"; // 绿色
    if (score >= 40) return "#f59e0b"; // 黄色
    if (score >= 20) return "#f97316"; // 橙色
    return "#ef4444"; // 红色
  };

  const totalRating = getRating(totalScore);
  const totalColor = getColor(totalScore);

  // ========== 顶部标题 ==========
  ctx.font = "24px 'Liberation Sans', 'Droid Sans Fallback'";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("综合评分", width / 2, 40);

  // ========== 中央大圆环 ==========
  const circleX = width / 2;
  const circleY = 240;
  const radius = 140;
  const lineWidth = 16;

  // 背景圆环（深灰色）
  ctx.beginPath();
  ctx.arc(circleX, circleY, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "#1a1a1a";
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.stroke();

  // 进度圆环（根据分数颜色）
  const progress = totalScore / 100;
  const startAngle = -Math.PI / 2; // 从顶部开始
  const endAngle = startAngle + Math.PI * 2 * progress;

  ctx.beginPath();
  ctx.arc(circleX, circleY, radius, startAngle, endAngle);
  ctx.strokeStyle = totalColor;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.stroke();

  // 圆环内部 - 分数
  ctx.font = "bold 120px 'Liberation Sans', 'Droid Sans Fallback'";
  ctx.fillStyle = totalColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(totalScore.toString(), circleX, circleY - 20);

  // 圆环内部 - 评级
  ctx.font = "48px 'Liberation Sans', 'Droid Sans Fallback'";
  ctx.fillStyle = totalColor;
  ctx.fillText(totalRating, circleX, circleY + 60);

  // ========== 底部分数卡片 ==========
  const cardY = 450;
  const cardSpacing = 240;
  const cardStartX = (width - cardSpacing * 3) / 2;

  const scores = [
    { label: "六爻评分", score: liuyaoScore },
    { label: "塔罗评分", score: tarotScore },
    { label: "梅花评分", score: meihuaScore },
    { label: "骰子评分", score: diceScore },
  ];

  scores.forEach((item, index) => {
    const cardX = cardStartX + index * cardSpacing;
    const rating = getRating(item.score);
    const color = getColor(item.score);

    // 标题
    ctx.font = "16px 'Liberation Sans', 'Droid Sans Fallback'";
    ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
    ctx.textAlign = "center";
    ctx.fillText(item.label, cardX, cardY);

    // 分数
    ctx.font = "bold 48px 'Liberation Sans', 'Droid Sans Fallback'";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(item.score.toString(), cardX, cardY + 40);

    // 评级
    ctx.font = "16px 'Liberation Sans', 'Droid Sans Fallback'";
    ctx.fillStyle = color;
    ctx.fillText(`(${rating})`, cardX, cardY + 70);
  });

  // ========== 底部品牌区 ==========
  ctx.font = "bold 36px 'Liberation Sans', 'Droid Sans Fallback'";
  ctx.fillStyle = "#06b6d4";
  ctx.textAlign = "center";
  ctx.fillText("LuckyScan", width / 2, 560);

  ctx.font = "14px 'Liberation Sans', 'Droid Sans Fallback'";
  ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
  ctx.fillText("分数仅供参考，不构成投资建议", width / 2, 595);

  // 返回 PNG Buffer
  return canvas.toBuffer("image/png");
}
