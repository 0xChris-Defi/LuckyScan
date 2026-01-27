import { generateOgImage } from "./server/ogImageGenerator.ts";
import fs from "fs/promises";

const testCA = "8Jx8AAHj86wbQgUTjGuj6GTTL5Ps3cqxKRTvpaJApump";

console.log("Testing full OG Image generation...");
console.log("CA:", testCA);

try {
  const imageBuffer = await generateOgImage(testCA);
  
  console.log("✅ OG Image generated successfully!");
  console.log("Image size:", imageBuffer.length, "bytes");
  
  // 保存到文件
  const outputPath = "/tmp/test_full_og.png";
  await fs.writeFile(outputPath, imageBuffer);
  console.log("✅ Image saved to:", outputPath);
  
} catch (error) {
  console.error("❌ Failed to generate OG Image:");
  console.error(error);
  process.exit(1);
}

process.exit(0);
