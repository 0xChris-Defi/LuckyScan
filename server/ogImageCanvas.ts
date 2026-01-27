import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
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

  // ========== 背景 ==========
  ctx.fillStyle = "#0a0a0a";
  ctx.fillRect(0, 0, width, height);

  // ========== 左侧区域 (450px) ==========
  const leftWidth = 450;
  
  // 左侧分隔线
  ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(leftWidth, 0);
  ctx.lineTo(leftWidth, height);
  ctx.stroke();

  // === 代币信息区 ===
  const tokenPadding = 20;
  let tokenY = tokenPadding;

  // Logo (渐变紫色方块)
  const logoSize = 48;
  const logoX = tokenPadding;
  const gradient = ctx.createLinearGradient(logoX, tokenY, logoX + logoSize, tokenY + logoSize);
  gradient.addColorStop(0, "#8b5cf6");
  gradient.addColorStop(1, "#ec4899");
  ctx.fillStyle = gradient;
  ctx.fillRect(logoX, tokenY, logoSize, logoSize);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
  ctx.lineWidth = 1;
  ctx.strokeRect(logoX, tokenY, logoSize, logoSize);

  // Logo 文字（代币符号首字母）
  ctx.font = "bold 24px 'Droid Sans Fallback'";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const firstLetter = (data.tokenSymbol || "?")[0].toUpperCase();
  ctx.fillText(firstLetter, logoX + logoSize / 2, tokenY + logoSize / 2);

  // 代币符号和名称
  const infoX = logoX + logoSize + 12;
  ctx.font = "bold 24px 'Droid Sans Fallback'";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(data.tokenSymbol || "UNKNOWN", infoX, tokenY + 4);

  ctx.font = "14px 'Droid Sans Fallback'";
  ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
  ctx.fillText(data.tokenName || "Unknown Token", infoX, tokenY + 32);

  // 价格和涨跌幅（右对齐）
  const priceX = leftWidth - tokenPadding;
  ctx.font = "20px 'Monaco', 'Droid Sans Fallback'";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "right";
  ctx.fillText("$0.00000", priceX, tokenY + 4);

  ctx.font = "14px 'Monaco', 'Droid Sans Fallback'";
  ctx.fillStyle = "#f87171";
  ctx.fillText("-0.00%", priceX, tokenY + 32);

  tokenY += logoSize + 12;

  // K线图占位区
  ctx.fillStyle = "#111111";
  ctx.fillRect(tokenPadding, tokenY, leftWidth - tokenPadding * 2, 100);
  ctx.font = "12px 'Droid Sans Fallback'";
  ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
  ctx.textAlign = "center";
  ctx.fillText("24小时价格走势", leftWidth / 2, tokenY + 50);

  // 代币信息区底部分隔线
  tokenY += 100 + 12;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, tokenY);
  ctx.lineTo(leftWidth, tokenY);
  ctx.stroke();

  // === 综合评分区 ===
  tokenY += 30;

  // 标题
  ctx.font = "bold 20px 'Droid Sans Fallback'";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.fillText("综合评分", leftWidth / 2, tokenY);
  tokenY += 30;

  // 大圆环
  const circleX = leftWidth / 2;
  const circleY = tokenY + 110;
  const radius = 90;

  // 背景圆环
  ctx.beginPath();
  ctx.arc(circleX, circleY, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "#1a1a1a";
  ctx.lineWidth = 16;
  ctx.stroke();

  // 进度圆环（根据评级选择颜色）
  const score = Math.round(data.finalScore || 0);
  const level = data.rating || "中平";
  let color = "#facc15"; // 默认黄色（中平）
  if (level === "大吉" || level === "吉") color = "#4ade80"; // 绿色
  else if (level === "凶") color = "#fb923c"; // 橙色
  else if (level === "大凶") color = "#ef4444"; // 红色

  const progress = score / 100;
  ctx.beginPath();
  ctx.arc(circleX, circleY, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
  ctx.strokeStyle = color;
  ctx.lineWidth = 16;
  ctx.lineCap = "round";
  ctx.stroke();

  // 中央分数（使用白色，更清晰）
  ctx.font = "bold 80px 'Droid Sans Fallback'";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(score.toString(), circleX, circleY - 10);

  // 评级文字（emoji + 文字）
  ctx.font = "32px 'Droid Sans Fallback'";
  ctx.fillStyle = color;
  let emoji = "😐";
  if (level === "大吉") emoji = "🤩";
  else if (level === "吉") emoji = "😊";
  else if (level === "凶") emoji = "😐";
  else if (level === "大凶") emoji = "😱";
  ctx.fillText(`${emoji} ${level}`, circleX, circleY + 50);

  tokenY = circleY + radius + 30;

  // 底部四个分数
  const scoreItems = [
    { label: "六爻", value: Math.round(reportData.liuyao?.score || 0), level: reportData.liuyao?.level || "中平" },
    { label: "梅花", value: Math.round(reportData.meihua?.score || 0), level: reportData.meihua?.level || "中平" },
    { label: "塔罗", value: Math.round(reportData.tarot?.score || 0), level: reportData.tarot?.level || "中平" },
    { label: "骰子", value: Math.round(reportData.dice?.score || 0), level: reportData.dice?.level || "中平" }
  ];

  const itemWidth = (leftWidth - tokenPadding * 2) / 4;
  scoreItems.forEach((item, index) => {
    const itemX = tokenPadding + itemWidth * index + itemWidth / 2;
    
    // 分数颜色
    let scoreColor = "#facc15";
    if (item.level === "大吉" || item.level === "吉") scoreColor = "#4ade80";
    else if (item.level === "凶") scoreColor = "#fb923c";
    else if (item.level === "大凶") scoreColor = "#ef4444";

    ctx.font = "bold 20px 'Droid Sans Fallback'";
    ctx.fillStyle = scoreColor;
    ctx.textAlign = "center";
    ctx.fillText(item.value.toString(), itemX, tokenY);

    ctx.font = "12px 'Droid Sans Fallback'";
    ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
    ctx.fillText(item.label, itemX, tokenY + 24);
  });

  // 底部 footer
  const footerY = height - 60;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, footerY);
  ctx.lineTo(leftWidth, footerY);
  ctx.stroke();

  ctx.font = "bold 16px 'Droid Sans Fallback'";
  ctx.fillStyle = "#06b6d4";
  ctx.textAlign = "center";
  ctx.fillText("LuckyScan", leftWidth / 2, footerY + 20);

  ctx.font = "11px 'Droid Sans Fallback'";
  ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
  ctx.fillText("融合古今智慧 · 分析加密未来", leftWidth / 2, footerY + 40);

  // ========== 右侧区域 ==========
  const rightX = leftWidth + 20;
  const rightWidth = width - leftWidth - 40;
  const cardGap = 20;
  const cardWidth = (rightWidth - cardGap) / 2;
  const cardHeight = (height - 60) / 2;

  // 绘制卡片背景
  const drawCard = (x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = "#111111";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
  };

  // === 卡片 1: 六爻卦象 ===
  const card1X = rightX;
  const card1Y = 20;
  drawCard(card1X, card1Y, cardWidth, cardHeight);

  ctx.font = "bold 18px 'Droid Sans Fallback'";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.fillText("📿 六爻卦象", card1X + 16, card1Y + 20);

  // 绘制卦象函数
  const drawHexagram = (x: number, y: number, name: string, lines: string[]) => {
    // 卦名
    ctx.font = "18px 'Droid Sans Fallback'";
    ctx.fillStyle = "#4ade80";
    ctx.textAlign = "center";
    ctx.fillText(name, x + 40, y);

    // 爻线（从下往上）
    const lineY = y + 24;
    for (let i = 0; i < 6; i++) {
      const isYang = lines[5 - i] === "yang";
      ctx.fillStyle = isYang ? "#facc15" : "#888888";
      const yPos = lineY + i * 18;
      
      if (isYang) {
        // 阳爻：实线
        ctx.fillRect(x, yPos, 80, 10);
      } else {
        // 阴爻：断线
        ctx.fillRect(x, yPos, 34, 10);
        ctx.fillRect(x + 46, yPos, 34, 10);
      }
    }
  };

  const liuyaoOriginalLines = reportData.liuyao?.original?.lines || Array(6).fill("yin");
  const liuyaoChangedLines = reportData.liuyao?.changed?.lines || Array(6).fill("yin");
  const hexagramStartX = card1X + (cardWidth - 200) / 2;
  const hexagramY = card1Y + 60;
  drawHexagram(hexagramStartX, hexagramY, reportData.liuyao?.original?.name || "未知", liuyaoOriginalLines);
  drawHexagram(hexagramStartX + 100, hexagramY, reportData.liuyao?.changed?.name || "未知", liuyaoChangedLines);

  // === 卡片 2: 梅花易数 ===
  const card2X = rightX + cardWidth + cardGap;
  const card2Y = 20;
  drawCard(card2X, card2Y, cardWidth, cardHeight);

  ctx.font = "bold 18px 'Droid Sans Fallback'";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.fillText("🌸 梅花易数", card2X + 16, card2Y + 20);

  // 绘制梅花卦象盒子
  const drawMeihuaBox = (x: number, y: number, lines: string[], label: string) => {
    // 盒子背景
    ctx.fillStyle = "#0a0a0a";
    ctx.fillRect(x, y, 70, 100);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, 70, 100);

    // 爻线
    const lineStartY = y + 30;
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = "#888888";
      ctx.fillRect(x + 12, lineStartY + i * 16, 46, 6);
    }

    // 标签
    ctx.font = "14px 'Droid Sans Fallback'";
    ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
    ctx.textAlign = "center";
    ctx.fillText(label, x + 35, y + 115);
  };

  const meihuaStartX = card2X + (cardWidth - 240) / 2;
  const meihuaY = card2Y + 80;
  drawMeihuaBox(meihuaStartX, meihuaY, [], "本卦");
  drawMeihuaBox(meihuaStartX + 80, meihuaY, [], "互卦");
  drawMeihuaBox(meihuaStartX + 160, meihuaY, [], "变卦");

  // === 卡片 3: 塔罗牌 ===
  const card3X = rightX;
  const card3Y = 20 + cardHeight + cardGap;
  drawCard(card3X, card3Y, cardWidth * 2 + cardGap, cardHeight);

  ctx.font = "bold 18px 'Droid Sans Fallback'";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.fillText("🎴 塔罗牌", card3X + 16, card3Y + 20);

  // 塔罗牌 emoji 映射
  const tarotSymbols: Record<string, string> = {
    "The Fool": "🃏", "The Magician": "🎩", "The High Priestess": "🌙",
    "The Empress": "👑", "The Emperor": "⚔️", "The Hierophant": "📿",
    "The Lovers": "💖", "The Chariot": "🏇", "Strength": "🦁",
    "The Hermit": "🕯️", "Wheel of Fortune": "🎡", "Justice": "⚖️",
    "The Hanged Man": "🙃", "Death": "💀", "Temperance": "🍷",
    "The Devil": "😈", "The Tower": "🏚️", "The Star": "⭐",
    "The Moon": "🌕", "The Sun": "☀️", "Judgement": "📯",
    "The World": "🌍"
  };

  const tarotCards = reportData.tarot?.cards || [];
  const tarotStartX = card3X + (cardWidth * 2 + cardGap - 410) / 2;
  const tarotY = card3Y + 60;

  for (let i = 0; i < Math.min(3, tarotCards.length); i++) {
    const card = tarotCards[i];
    const cardX = tarotStartX + i * 140;

    // 卡片背景
    ctx.fillStyle = "#0a0a0a";
    ctx.fillRect(cardX, tarotY, 130, 200);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    ctx.lineWidth = 2;
    ctx.strokeRect(cardX, tarotY, 130, 200);

    // Emoji
    const emoji = tarotSymbols[card.name] || "🎴";
    ctx.font = "56px 'Droid Sans Fallback'";
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText(emoji, cardX + 65, tarotY + 80);

    // 卡片名称
    ctx.font = "14px 'Droid Sans Fallback'";
    ctx.fillStyle = "#ffffff";
    const cardName = card.name_zh || card.name || "未知";
    ctx.fillText(cardName, cardX + 65, tarotY + 140);

    // 正逆位
    ctx.font = "13px 'Droid Sans Fallback'";
    ctx.fillStyle = "#4ade80";
    const position = card.position === "upright" ? "正位" : "逆位";
    ctx.fillText(position, cardX + 65, tarotY + 165);
  }

  // === 卡片 4: 占星骰子 ===
  const card4X = rightX;
  const card4Y = 20 + cardHeight + cardGap;
  // 注意：塔罗牌占据了整个底部宽度，所以骰子卡片不需要单独绘制
  // 但根据设计稿，骰子应该在右下角，所以我们调整布局

  // 重新调整：塔罗牌占 2/3，骰子占 1/3
  const tarotCardWidth = (cardWidth * 2 + cardGap) * 2 / 3;
  const diceCardWidth = (cardWidth * 2 + cardGap) * 1 / 3 - cardGap;

  // 重新绘制塔罗牌卡片（调整宽度）
  ctx.clearRect(card3X, card3Y, cardWidth * 2 + cardGap, cardHeight);
  drawCard(card3X, card3Y, tarotCardWidth, cardHeight);

  ctx.font = "bold 18px 'Droid Sans Fallback'";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.fillText("🎴 塔罗牌", card3X + 16, card3Y + 20);

  // 重新绘制塔罗牌（调整位置）
  const tarotStartX2 = card3X + (tarotCardWidth - 410) / 2;
  for (let i = 0; i < Math.min(3, tarotCards.length); i++) {
    const card = tarotCards[i];
    const cardX = tarotStartX2 + i * 140;

    ctx.fillStyle = "#0a0a0a";
    ctx.fillRect(cardX, tarotY, 130, 200);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    ctx.lineWidth = 2;
    ctx.strokeRect(cardX, tarotY, 130, 200);

    const emoji = tarotSymbols[card.name] || "🎴";
    ctx.font = "56px 'Droid Sans Fallback'";
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText(emoji, cardX + 65, tarotY + 80);

    ctx.font = "14px 'Droid Sans Fallback'";
    ctx.fillStyle = "#ffffff";
    const cardName = card.name_zh || card.name || "未知";
    ctx.fillText(cardName, cardX + 65, tarotY + 140);

    ctx.font = "13px 'Droid Sans Fallback'";
    ctx.fillStyle = "#4ade80";
    const position = card.position === "upright" ? "正位" : "逆位";
    ctx.fillText(position, cardX + 65, tarotY + 165);
  }

  // 绘制骰子卡片
  const diceCardX = card3X + tarotCardWidth + cardGap;
  drawCard(diceCardX, card3Y, diceCardWidth, cardHeight);

  ctx.font = "bold 18px 'Droid Sans Fallback'";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.fillText("🎲 占星骰子", diceCardX + 16, card3Y + 20);

  // 骰子信息
  const diceItems = [
    { label: "行星", value: reportData.dice?.planet?.name_zh || "未知" },
    { label: "星座", value: reportData.dice?.zodiac?.name_zh || "未知" },
    { label: "宫位", value: reportData.dice?.house?.name_zh || "未知" }
  ];

  const diceStartY = card3Y + 80;
  diceItems.forEach((item, index) => {
    const itemY = diceStartY + index * 60;

    // 背景框
    ctx.fillStyle = "#0a0a0a";
    ctx.fillRect(diceCardX + 16, itemY, diceCardWidth - 32, 48);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    ctx.lineWidth = 2;
    ctx.strokeRect(diceCardX + 16, itemY, diceCardWidth - 32, 48);

    // 标签
    ctx.font = "13px 'Droid Sans Fallback'";
    ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
    ctx.textAlign = "left";
    ctx.fillText(item.label, diceCardX + 28, itemY + 20);

    // 值
    ctx.font = "bold 16px 'Droid Sans Fallback'";
    ctx.fillStyle = "#06b6d4";
    ctx.textAlign = "right";
    ctx.fillText(item.value, diceCardX + diceCardWidth - 28, itemY + 20);
  });

  // 返回 PNG Buffer
  return canvas.toBuffer("image/png");
}
