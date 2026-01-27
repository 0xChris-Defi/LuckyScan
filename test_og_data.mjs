import { getDivinationCache } from "./server/db.ts";

const testCA = "8Jx8AAHj86wbQgUTjGuj6GTTL5Ps3cqxKRTvpaJApump".toLowerCase(); // 用户提供的真实 CA

console.log("Testing OG Image data structure...");
console.log("CA:", testCA);

const cache = await getDivinationCache(testCA);

if (!cache) {
  console.log("❌ No data found for this CA");
  process.exit(1);
}

console.log("\n✅ Data found!");
console.log("\nCache fields:");
console.log("- contractAddress:", cache.contractAddress);
console.log("- tokenSymbol:", cache.tokenSymbol);
console.log("- tokenName:", cache.tokenName);
console.log("- finalScore:", cache.finalScore);
console.log("- rating:", cache.rating);
console.log("- reportData type:", typeof cache.reportData);

if (typeof cache.reportData === 'string') {
  try {
    const reportData = JSON.parse(cache.reportData);
    console.log("\n✅ reportData parsed successfully");
    console.log("\nreportData structure:");
    console.log("- tokenInfo:", reportData.tokenInfo ? "exists" : "missing");
    console.log("- liuyao:", reportData.liuyao ? "exists" : "missing");
    console.log("- meihua:", reportData.meihua ? "exists" : "missing");
    console.log("- tarot:", reportData.tarot ? "exists" : "missing");
    console.log("- astroDice:", reportData.astroDice ? "exists" : "missing");
    
    console.log("\nFull reportData structure:");
    console.log(JSON.stringify(reportData, null, 2).substring(0, 2000)); // 只显示前 2000 个字符
  } catch (error) {
    console.log("❌ Failed to parse reportData:", error.message);
  }
} else {
  console.log("\n⚠️ reportData is not a string, it's:", cache.reportData);
}

process.exit(0);
