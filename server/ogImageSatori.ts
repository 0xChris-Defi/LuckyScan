import satori from "satori";
import sharp from "sharp";
import { readFileSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";
import OGImageTemplate from "./OGImageTemplate";
import { getDivinationCache } from "./db";
import { safeJsonParseOrNull } from "../shared/jsonUtils";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 加载字体
const fontRegular = readFileSync(join(__dirname, "../fonts/DroidSansFallbackFull.ttf"));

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

  // 准备组件 props
  const props = {
    tokenSymbol: data.tokenSymbol || "UNKNOWN",
    tokenName: data.tokenName || "Unknown Token",
    tokenPrice: reportData.token_info?.price || 0,
    priceChange24h: reportData.token_info?.price_change_24h || 0,
    finalScore: Math.round(data.finalScore || 0),
    level: data.rating || "中平",
    liuyaoScore: Math.round(reportData.liuyao?.score || 0),
    meihuaScore: Math.round(reportData.meihua?.score || 0),
    tarotScore: Math.round(reportData.tarot?.score || 0),
    diceScore: Math.round(reportData.dice?.score || 0),
    liuyaoOriginalName: reportData.liuyao?.original?.name || "未知",
    liuyaoChangedName: reportData.liuyao?.changed?.name || "未知",
    liuyaoOriginalLines: reportData.liuyao?.original?.lines || Array(6).fill("yin"),
    liuyaoChangedLines: reportData.liuyao?.changed?.lines || Array(6).fill("yin"),
    tarotCards: (reportData.tarot?.cards || []).map((card: any) => ({
      name: card.name_zh || card.name || "未知",
      position: card.position === "upright" ? "正位" : "逆位",
    })),
    astroPlanet: reportData.dice?.planet?.name_zh || "未知",
    astroZodiac: reportData.dice?.zodiac?.name_zh || "未知",
    astroHouse: reportData.dice?.house?.name_zh || "未知",
  };

  // 使用 Satori 生成 SVG
  const svg = await satori(
    OGImageTemplate(props),
    {
      width: 1200,
      height: 630,
      fonts: [
        {
          name: "Droid Sans Fallback",
          data: fontRegular,
          weight: 400,
          style: "normal",
        },
      ],
    }
  );

  // 使用 sharp 将 SVG 转换为 PNG
  const pngBuffer = await sharp(Buffer.from(svg))
    .png()
    .toBuffer();

  return pngBuffer;
}
