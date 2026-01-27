import { generateOGImage } from "./server/ogImageCanvas.ts";

const ca = "8Jx8AAHj86wbQgUTjGuj6GTTL5Ps3cqxKRTvpaJApump";

try {
  console.log("[Test] Generating OG Image for CA:", ca);
  const buffer = await generateOGImage(ca);
  console.log("[Test] Generated buffer size:", buffer.length);
  
  // 保存到文件
  const fs = await import("fs");
  fs.writeFileSync("/tmp/test_canvas_og.png", buffer);
  console.log("[Test] Saved to /tmp/test_canvas_og.png");
} catch (error) {
  console.error("[Test] Error:", error);
}
