import { execFile } from "child_process";
import { promisify } from "util";
import { getDivinationCache } from "./db";
import path from "path";
import fs from "fs/promises";
import { fileURLToPath } from "url";
import { safeJsonParseOrNull } from "../shared/jsonUtils";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const execFileAsync = promisify(execFile);

// 获取评级对应的 emoji
function getLevelEmoji(level: string): string {
  const emojiMap: Record<string, string> = {
    "大吉": "😊",
    "吉": "😊",
    "中平": "😐",
    "凶": "😐",
    "大凶": "😱",
  };
  return emojiMap[level] || "😐";
}

// 将卦象数据转换为爸线数组
function hexagramToLines(hexagram: any): string[] {
  // hexagram.lines 是一个数组，每个元素包含 type 字段："阳" 或 "阴"
  if (!hexagram || !hexagram.lines || !Array.isArray(hexagram.lines)) {
    // 如果数据不存在，返回默认的 6 个阴爸
    return Array(6).fill("yin");
  }
  
  return hexagram.lines.map((line: any) => {
    return line.type === "阳" ? "yang" : "yin";
  });
}

export async function generateOgImage(ca: string): Promise<Buffer> {
  // 严格验证合约地址格式，防止命令注入
  if (!/^[a-zA-Z0-9]{32,44}$/.test(ca)) {
    throw new Error("Invalid contract address format");
  }
  
  // 从数据库获取占卜数据（使用小写地址查询）
  console.log("[OG Image] 查询 CA:", ca);
  const cache = await getDivinationCache(ca.toLowerCase());
  console.log("[OG Image] 数据库结果:", cache ? "found" : "not found");

  if (!cache) {
    throw new Error("未找到该代币的占卜数据");
  }

  console.log("[OG Image] reportData 类型:", typeof cache.reportData);
  
  // 解析 JSON 字符串 (使用安全的JSON解析)
  let reportData: unknown;
  if (typeof cache.reportData === 'string') {
    reportData = safeJsonParseOrNull(cache.reportData);
    if (!reportData) {
      console.error("[OG Image] reportData 解析失败");
      throw new Error("数据解析失败");
    }
    console.log("[OG Image] reportData 解析成功");
  } else {
    reportData = cache.reportData;
  }

  // 准备 Python 脚本需要的数据
  const imageData = {
    tokenSymbol: reportData.token_info.symbol,
    tokenName: reportData.token_info.name,
    tokenPrice: reportData.token_info.price,
    priceChange24h: reportData.token_info.price_change_24h,
    priceChangeColor: reportData.token_info.price_change_24h >= 0 ? "#4ade80" : "#f87171",
    priceChangeSign: reportData.token_info.price_change_24h >= 0 ? "+" : "",
    
    finalScore: Math.round(cache.finalScore ?? 0),
    level: cache.rating ?? "中平",
    levelEmoji: getLevelEmoji(cache.rating ?? "中平"),
    
    liuyaoScore: Math.round(cache.liuyaoScore ?? 0),
    meihuaScore: Math.round(cache.meihuaScore ?? 0),
    tarotScore: Math.round(cache.tarotScore ?? 0),
    diceScore: Math.round(cache.diceScore ?? 0),
    
    liuyaoOriginalName: reportData.liuyao.bengua.name,
    liuyaoChangedName: reportData.liuyao.biangua.name,
    liuyaoOriginalLines: hexagramToLines(reportData.liuyao.bengua),
    liuyaoChangedLines: hexagramToLines(reportData.liuyao.biangua),
    
    tarotCards: reportData.tarot.cards.map((card: any) => ({
      emoji: card.emoji ?? "🎴",
      name: card.name ?? "未知",
      position: card.position === "upright" ? "正位" : "逆位",
    })),
    
    astroPlanet: reportData.dice?.planet?.name_cn ?? "未知",
    astroZodiac: reportData.dice?.zodiac?.name_cn ?? "未知",
    astroHouse: reportData.dice?.house?.name_cn ?? "未知",
  };

  // 生成临时文件路径
  const outputPath = path.join("/tmp", `og_${ca}_${Date.now()}.png`);
  const scriptPath = "/home/ubuntu/luckyscan_web/scripts/generate_og_image.py";

  // 调用 Python 脚本生成图片（使用 execFile 防止命令注入）
  const jsonData = JSON.stringify(imageData);

  try {
    await execFileAsync("python3", [scriptPath, outputPath, jsonData]);
    
    // 读取生成的图片
    const imageBuffer = await fs.readFile(outputPath);
    
    // 删除临时文件
    await fs.unlink(outputPath).catch(() => {});
    
    return imageBuffer;
  } catch (error) {
    console.error("生成 OG Image 失败:", error);
    if (error instanceof Error) {
      console.error("错误消息:", error.message);
      console.error("错误堆栈:", error.stack);
    }
    throw error;
  }
}
