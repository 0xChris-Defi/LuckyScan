import { generateOGImage } from "./server/ogImageSatori.ts";
import { writeFileSync } from "fs";

const testCA = "8Jx8AAHj86wbQgUTjGuj6GTTL5Ps3cqxKRTvpaJApump";

console.log("Testing Satori OG Image generation...");
console.log("CA:", testCA);

try {
  const imageBuffer = await generateOGImage(testCA);
  writeFileSync("/tmp/test_satori_og.png", imageBuffer);
  console.log("✅ Success! Image saved to /tmp/test_satori_og.png");
  console.log("Image size:", imageBuffer.length, "bytes");
} catch (error) {
  console.error("❌ Error:", error);
  console.error("Stack:", error.stack);
}
