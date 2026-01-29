import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { join } from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";
import { getDivinationCache } from "./db";
import { safeJsonParseOrNull } from "../shared/jsonUtils";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 注册字体（使用项目内路径，确保生产环境可用）
GlobalFonts.registerFromPath(join(__dirname, "../fonts/LiberationSans-Regular.ttf"), "Liberation Sans");
GlobalFonts.registerFromPath(join(__dirname, "../fonts/LiberationSans-Bold.ttf"), "Liberation Sans Bold");
GlobalFonts.registerFromPath(join(__dirname, "../fonts/DroidSansFallbackFull.ttf"), "DroidSansFallback");
GlobalFonts.registerFromPath(join(__dirname, "../fonts/NotoColorEmoji.ttf"), "NotoColorEmoji");

console.log("[OG Image] 已注册字体:", GlobalFonts.families.map(f => f.family));

export async function generateOGImage(ca: string): Promise<Buffer> {
  // 从数据库获取数据
  const data = await getDivinationCache(ca);
  if (!data) {
    throw new Error("未找到该代币的占卜数据");
  }

  // 解析 reportData (使用安全的JSON解析)
  const reportData = typeof data.reportData === "string" 
    ? safeJsonParseOrNull(data.reportData) 
    : data.reportData;
  
  if (!reportData) {
    throw new Error("无法解析占卜数据");
  }

  // 创建 Canvas
  const width = 1200;
  const height = 630;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  // ========== 背景 ==========
  ctx.fillStyle = "#0a0a0a";
  ctx.fillRect(0, 0, width, height);

  // ========== 从数据库获取已计算好的分数 ==========
  const liuyaoScore = Math.round(data.liuyaoScore || 0);
  const meihuaScore = Math.round(data.meihuaScore || 0);
  const tarotScore = Math.round(data.tarotScore || 0);
  const diceScore = Math.round(data.diceScore || 0);
  const totalScore = Math.round(data.finalScore || 0);
  const totalRating = data.rating || "中平";

  // 评级函数（用于各项分数）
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

  const totalColor = getColor(totalScore);

  // ========== 顶部信息栏 ==========
  const topY = 50;
  
  // 左侧：代币信息
  // Logo（紫色渐变圆形）
  const logoX = 80;
  const logoY = topY;
  const logoRadius = 24;
  const gradient = ctx.createLinearGradient(logoX - logoRadius, logoY - logoRadius, logoX + logoRadius, logoY + logoRadius);
  gradient.addColorStop(0, "#a855f7");
  gradient.addColorStop(1, "#ec4899");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(logoX, logoY, logoRadius, 0, Math.PI * 2);
  ctx.fill();
  
  // Logo 内字母
  ctx.font = "bold 20px 'Liberation Sans'";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const tokenSymbol = reportData.token_info?.symbol || "?";
  ctx.fillText(tokenSymbol.charAt(0).toUpperCase(), logoX, logoY);
  
  // 代币名称（支持 Emoji）
  ctx.font = "bold 20px 'NotoColorEmoji', 'DroidSansFallback', 'Liberation Sans'";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(tokenSymbol, logoX + logoRadius + 15, topY - 20);
  
  // 代币地址（缩略）
  ctx.font = "14px 'Liberation Sans'";
  ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
  const shortCA = `${ca.slice(0, 6)}...${ca.slice(-4)}`;
  ctx.fillText(shortCA, logoX + logoRadius + 15, topY + 5);
  
  // 右侧：LuckyScan 品牌
  const brandX = width - 80;
  ctx.font = "bold 24px 'Liberation Sans', 'Droid Sans Fallback'";
  const brandGradient = ctx.createLinearGradient(brandX - 100, topY - 20, brandX + 100, topY + 20);
  brandGradient.addColorStop(0, "#06b6d4");
  brandGradient.addColorStop(1, "#3b82f6");
  ctx.fillStyle = brandGradient;
  ctx.textAlign = "right";
  ctx.textBaseline = "top";
  ctx.fillText("LuckyScan", brandX, topY - 20);
  
  // 品牌 Slogan
  ctx.font = "11px 'Liberation Sans', 'Droid Sans Fallback'";
  ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
  ctx.fillText("分数仅供参考，不构成投资建议", brandX, topY + 10);

  // ========== 主内容  // 移除“综合评分”文字，让设计更简洁

  // ========== 中央圆环（缩小尺寸）==========
  const circleX = width / 2;
  const circleY = 260;
  const radius = 100; // 从 140 减小到 100
  const lineWidth = 14; // 从 16 减小到 14

  // 背景圆环（深灰色）
  ctx.beginPath();
  ctx.arc(circleX, circleY, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "#1a1a1a";
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.stroke();

  // 进度圆环（根据分数颜色，添加发光效果）
  const progress = totalScore / 100;
  const startAngle = -Math.PI / 2; // 从顶部开始
  const endAngle = startAngle + Math.PI * 2 * progress;

  // 添加发光效果（参考前端 glow-text 样式）
  ctx.shadowColor = totalColor;
  ctx.shadowBlur = 20; // 模糊半径
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;

  ctx.beginPath();
  ctx.arc(circleX, circleY, radius, startAngle, endAngle);
  ctx.strokeStyle = totalColor;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.stroke();

  // 清除 shadow 设置，避免影响后续元素
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;

  // 圆环内部 - 分数（缩小字体）
  ctx.font = "bold 64px 'Liberation Sans'"; // 从 120px 减小到 64px
  ctx.fillStyle = totalColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(totalScore.toString(), circleX, circleY - 10);

  // 圆环内部 - 评级（缩小字体）
  // 只使用 Droid Sans Fallback，确保中文正常显示
  ctx.font = "28px 'DroidSansFallback'"; // 从 48px 减小到 28px
  ctx.fillStyle = totalColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(totalRating, circleX, circleY + 35);

  // ========== 底部分数卡片（上移并添加几何图标）==========
  const cardY = 410; // 从 450 上移到 410
  const cardWidth = 200;
  const cardHeight = 140;
  const cardSpacing = 20;
  const totalCardsWidth = cardWidth * 4 + cardSpacing * 3;
  const cardStartX = (width - totalCardsWidth) / 2;

  const scores = [
    { label: "六爻评分", score: liuyaoScore },
    { label: "塔罗评分", score: tarotScore },
    { label: "梅花评分", score: meihuaScore },
    { label: "骰子评分", score: diceScore },
  ];

  scores.forEach((item, index) => {
    const cardX = cardStartX + index * (cardWidth + cardSpacing);
    const rating = getRating(item.score);
    const color = getColor(item.score);

    // 卡片背景
    ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardWidth, cardHeight, 12);
    ctx.fill();
    ctx.stroke();

    // 计算居中对称的垂直位置
    // 卡片高度 140px，三个元素均匀分布
    const centerY = cardY + cardHeight / 2;
    
    // 标题（支持中文）
    ctx.font = "14px 'DroidSansFallback', 'Liberation Sans'";
    ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(item.label, cardX + cardWidth / 2, centerY - 35);

    // 分数
    ctx.font = "bold 36px 'Liberation Sans'";
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(item.score.toString(), cardX + cardWidth / 2, centerY);

    // 评级（支持中文和括号）
    ctx.font = "14px 'DroidSansFallback', 'Liberation Sans'";
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`(${rating})`, cardX + cardWidth / 2, centerY + 35);
  });

  // 返回 PNG Buffer
  return canvas.toBuffer("image/png");
}
