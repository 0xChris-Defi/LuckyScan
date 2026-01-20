import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { useRef, useState } from "react";
import { Camera, Loader2, X, Star } from "lucide-react";
import { toPng } from "html-to-image";
import type { DivinationReport, YaoLine, TarotCard, TokenInfo } from "@shared/divination-types";
import { trpc } from "@/lib/trpc";
import MiniPriceChart from "@/components/MiniPriceChart";

type DivinationData = DivinationReport;

interface ReportDialogV2Props {
  open: boolean;
  onClose: () => void;
  data: (DivinationData & {
    queryCount?: number;
    fromCache?: boolean;
    cachedAt?: number;
    priceData?: any;
  }) | null;
}

export default function ReportDialogV2({
  open,
  onClose,
  data,
}: ReportDialogV2Props) {
  const reportRef = useRef<HTMLDivElement>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [activeTab, setActiveTab] = useState<'chart' | 'overview' | 'risk' | 'activity'>('overview');
  
  // 收藏功能
  const { data: favoriteCheck } = trpc.favorites.check.useQuery(
    { contractAddress: data?.token_info.address || "" },
    { enabled: !!data?.token_info.address }
  );
  const addFavorite = trpc.favorites.add.useMutation();
  const removeFavorite = trpc.favorites.remove.useMutation();
  const utils = trpc.useUtils();
  
  const isFavorited = favoriteCheck?.isFavorited || false;
  
  const handleToggleFavorite = async () => {
    if (!data) return;
    
    try {
      if (isFavorited) {
        await removeFavorite.mutateAsync({
          contractAddress: data.token_info.address,
        });
      } else {
        await addFavorite.mutateAsync({
          contractAddress: data.token_info.address,
          tokenName: data.token_info.name,
          tokenSymbol: data.token_info.symbol,
        });
      }
      // 刷新收藏状态
      utils.favorites.check.invalidate();
      utils.favorites.list.invalidate();
    } catch (error) {
      console.error("收藏操作失败:", error);
    }
  };

  const handleScreenshot = async () => {
    if (!reportRef.current || isCapturing) return;

    setIsCapturing(true);
    try {
      const dataUrl = await toPng(reportRef.current, {
        quality: 1,
        pixelRatio: 2,
        backgroundColor: "#0a0a0a",
      });

      const link = document.createElement("a");
      link.download = `LuckyScan-${data?.token_info.symbol}-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error("Screenshot error:", error);
    } finally {
      setIsCapturing(false);
    }
  };

  if (!data) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-[420px] h-[90vh] p-0 bg-transparent border-none overflow-hidden">
        <VisuallyHidden>
          <DialogTitle>{data?.token_info.symbol} 占卜分析报告</DialogTitle>
        </VisuallyHidden>
        <div className="relative h-full flex flex-col">
          {/* 顶部操作栏 */}
          <div className="absolute top-2 right-2 z-50 flex gap-2">
            <button
              onClick={handleToggleFavorite}
              disabled={addFavorite.isPending || removeFavorite.isPending}
              className={`p-2 rounded-lg transition-colors disabled:opacity-50 ${
                isFavorited
                  ? "bg-yellow-500/20 hover:bg-yellow-500/30"
                  : "bg-white/10 hover:bg-white/20"
              }`}
            >
              <Star
                className={`w-4 h-4 ${
                  isFavorited ? "text-yellow-400 fill-yellow-400" : "text-white"
                }`}
              />
            </button>
            <button
              onClick={handleScreenshot}
              disabled={isCapturing}
              className="p-2 bg-cyan-500/20 hover:bg-cyan-500/30 rounded-lg transition-colors disabled:opacity-50"
            >
              {isCapturing ? (
                <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
              ) : (
                <Camera className="w-4 h-4 text-cyan-400" />
              )}
            </button>
            <button
              onClick={onClose}
              className="p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
            >
              <X className="w-4 h-4 text-white" />
            </button>
          </div>

          {/* 可滚动内容区域 */}
          <div className="flex-1 overflow-y-auto">
            <div
              ref={reportRef}
              className="w-[400px] mx-auto bg-[#0a0a0a] text-white"
            >
              {/* Token Header */}
              <TokenHeader 
                token={data.token_info} 
                queryCount={data.queryCount}
                fromCache={data.fromCache}
                cachedAt={data.cachedAt}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
              />

              {/* Divination Content */}
              <div className="px-3 py-2 space-y-3">
                {/* 日期时间信息 */}
                <GlassCard>
                <DivinationMeta
                  tokenName={data.token_info.symbol}
                  timestamp={data.timestamp}
                  ganzhi={data.liuyao.ganzhi}
                  jieqi={data.liuyao.jieqi}
                  kongwang={data.liuyao.kongwang}
                  lunarDate={data.liuyao.lunarDate}
                />
                </GlassCard>

                {/* 六爻排盘 */}
                <GlassCard>
                  <LiuyaoModule liuyao={data.liuyao} />
                </GlassCard>

                {/* 梅花易数 */}
                <GlassCard>
                  <MeihuaModule
                    meihua={data.meihua}
                    tokenName={data.token_info.symbol}
                  />
                </GlassCard>

                {/* 塔罗牌 */}
                <TarotModule cards={data.tarot} />

                {/* 占星骰子 */}
                <GlassCard>
                  <AstroDiceModule dice={data.dice} />
                </GlassCard>

                {/* 综合评分 */}
                <ScoreSummary scores={data.scores} />

                {/* 品牌标识 */}
                <div className="text-center py-4">
                  <span className="text-cyan-400 font-semibold text-lg tracking-wide">
                    LuckyScan
                  </span>
                  <p className="text-[10px] text-white/30 mt-1">
                    分数仅供参考，不构成投资
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ========== 子组件 ==========

function GlassCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-[#111111] border border-white/5 rounded-lg overflow-hidden">
      {children}
    </div>
  );
}

function TokenHeader({ 
  token, 
  queryCount, 
  fromCache, 
  cachedAt,
  activeTab,
  setActiveTab
}: { 
  token: TokenInfo;
  queryCount?: number;
  fromCache?: boolean;
  cachedAt?: number;
  activeTab: 'chart' | 'overview' | 'risk' | 'activity';
  setActiveTab: (tab: 'chart' | 'overview' | 'risk' | 'activity') => void;
}) {
  const isPositive = token.price_change_24h >= 0;
  
  // 获取价格历史数据
  const { data: priceData } = trpc.history.getTokenPriceHistory.useQuery(
    { contractAddress: token.address },
    { enabled: !!token.address }
  );

  return (
    <div className="bg-[#0a0a0a] border-b border-white/5">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-3 py-2">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
            <span className="text-[8px] font-bold text-white">R</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-white text-sm">
                {token.symbol}
              </span>
              <span className="text-[10px] text-white/40">
                {token.name.slice(0, 20)}...
              </span>
              {queryCount && queryCount > 0 && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-accent/20 text-accent font-semibold">
                  🔥 已被查询 {queryCount.toLocaleString()} 次
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-sm font-mono text-white">{token.price}</div>
          <div
            className={`text-xs font-mono ${
              isPositive ? "text-green-400" : "text-red-400"
            }`}
          >
            {isPositive ? "+" : ""}
            {token.price_change_24h.toFixed(2)}%
          </div>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="flex gap-4 px-3 border-b border-white/5">
        <button 
          onClick={() => setActiveTab('chart')}
          className={`text-xs py-2 ${
            activeTab === 'chart' 
              ? 'text-white border-b-2 border-green-500' 
              : 'text-white/40'
          }`}
        >
          图表
        </button>
        <button 
          onClick={() => setActiveTab('overview')}
          className={`text-xs py-2 ${
            activeTab === 'overview' 
              ? 'text-white border-b-2 border-green-500' 
              : 'text-white/40'
          }`}
        >
          概况
        </button>
        <button 
          onClick={() => setActiveTab('risk')}
          className={`text-xs py-2 ${
            activeTab === 'risk' 
              ? 'text-white border-b-2 border-green-500' 
              : 'text-white/40'
          }`}
        >
          风险
        </button>
        <button 
          onClick={() => setActiveTab('activity')}
          className={`text-xs py-2 ${
            activeTab === 'activity' 
              ? 'text-white border-b-2 border-green-500' 
              : 'text-white/40'
          }`}
        >
          动态
        </button>
      </div>
      {/* Tab Content */}
      {activeTab === 'chart' && (
        <div className="p-3">
          {priceData?.prices && priceData.prices.length > 0 ? (
            <div className="space-y-2">
              <div className="text-xs text-white/60">📈 24小时价格走势</div>
              <MiniPriceChart prices={priceData.prices} height={200} />
            </div>
          ) : (
            <div className="flex items-center justify-center h-32 text-white/40 text-sm">
              {priceData?.useMockData ? '使用模拟数据' : '加载价格数据中...'}
            </div>
          )}
        </div>
      )}

      {activeTab === 'overview' && (
        <>
          {/* Price Chart */}
          <div className="p-3">
            {priceData?.prices && priceData.prices.length > 0 ? (
              <div className="space-y-2">
                <div className="text-xs text-white/60">📈 24小时价格走势</div>
                <MiniPriceChart prices={priceData.prices} height={120} />
              </div>
            ) : (
              <div className="flex items-center justify-center h-32 text-white/40 text-sm">
                {priceData?.useMockData ? '使用模拟数据' : '加载价格数据中...'}
              </div>
            )}
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-4 gap-2 px-3 py-2 border-t border-white/5 text-[10px]">
            <div>
              <div className="text-white/40">持币地址数</div>
              <div className="text-white font-mono">789.00</div>
            </div>
            <div>
              <div className="text-white/40">Top100</div>
              <div className="text-white font-mono">0.00%</div>
            </div>
            <div>
              <div className="text-white/40">当前市值</div>
              <div className="text-white font-mono">{token.market_cap}</div>
            </div>
            <div>
              <div className="text-white/40">平均持币金额</div>
              <div className="text-white font-mono">$0.00</div>
            </div>
          </div>
        </>
      )}

      {activeTab === 'risk' && (
        <div className="p-3 flex items-center justify-center h-32 text-white/40 text-sm">
          风险分析功能开发中...
        </div>
      )}

      {activeTab === 'activity' && (
        <div className="p-3 flex items-center justify-center h-32 text-white/40 text-sm">
          动态信息功能开发中...
        </div>
      )}
    </div>
  );
}

function DivinationMeta({
  tokenName,
  timestamp,
  ganzhi,
  jieqi,
  kongwang,
  lunarDate,
}: {
  tokenName: string;
  timestamp: number;
  ganzhi: { year: string; month: string; day: string; hour: string };
  jieqi: { current: string; start: string; end: string };
  kongwang: { day: string; hour: string };
  lunarDate: string;
}) {
  // 转换为北京时间显示
  const date = new Date(timestamp);
  const beijingOffset = 8 * 60;
  const localOffset = date.getTimezoneOffset();
  const beijingTime = new Date(timestamp + (beijingOffset + localOffset) * 60 * 1000);
  
  const dateStr = beijingTime.toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="p-3 space-y-2 text-[11px]">
      <div className="flex justify-between">
        <span className="text-white/60">事项</span>
        <span className="text-white">{tokenName} (卦象)</span>
      </div>
      <div className="flex justify-between">
        <span className="text-white/60">日期</span>
        <span className="text-white">{dateStr} ({lunarDate})</span>
      </div>
      <div className="flex justify-between">
        <span className="text-white/60">节气</span>
        <span className="text-white">{jieqi.current} {jieqi.start} ~ {jieqi.end}</span>
      </div>
      <div className="flex justify-between">
        <span className="text-white/60">干支</span>
        <div className="flex gap-1">
          <span className="text-white">{ganzhi.year}</span>
          <span className="px-1.5 py-0.5 bg-amber-500/20 text-amber-400 rounded text-[10px]">
            {ganzhi.month}
          </span>
          <span className="px-1.5 py-0.5 bg-red-500/20 text-red-400 rounded text-[10px]">
            {ganzhi.day}
          </span>
          <span className="text-white">{ganzhi.hour}</span>
        </div>
      </div>
      <div className="flex justify-between">
        <span className="text-white/60">空亡</span>
        <span className="text-white">{kongwang.day} {kongwang.hour}</span>
      </div>
    </div>
  );
}

function LiuyaoModule({ liuyao }: { liuyao: DivinationData["liuyao"] }) {
  const positionColors: Record<string, string> = {
    "初": "text-red-400",
    "二": "text-red-400",
    "三": "text-red-400",
    "四": "text-blue-400",
    "五": "text-blue-400",
    "上": "text-blue-400",
  };
  
  // 六神颜色映射
  const liushenColors: Record<string, string> = {
    "龙": "text-cyan-400",    // 青龙
    "雀": "text-red-400",     // 朱雀
    "勾": "text-yellow-600",  // 勾陈
    "蛇": "text-orange-400",  // 腾蛇
    "虎": "text-gray-300",    // 白虎
    "武": "text-purple-400",  // 玄武
  };
  
  return (
    <div className="p-3">
      {/* Headers */}
      <div className="flex justify-between mb-3">
        <div className="text-center flex-1">
          <span className="text-white font-medium">{liuyao.bengua.name}</span>
          <span className="text-white/40 text-xs ml-1">(兑)</span>
        </div>
        {liuyao.biangua && (
          <div className="text-center flex-1">
            <span className="text-white font-medium">
              {liuyao.biangua.name}
            </span>
            <span className="text-white/40 text-xs ml-1">(坎)</span>
          </div>
        )}
      </div>

      {/* Hexagram Lines */}
      <div className="space-y-1.5">
        {liuyao.bengua.lines.map((line, i) => (
          <div key={i} className="flex items-center text-[11px] gap-4">
            {/* Left side - Bengua */}
            <div className="flex items-center gap-1.5">
              {/* 位置 + 六神 + 六亲 + 地支五行 */}
              <span className={`w-3 ${positionColors[line.position]}`}>
                {line.position}
              </span>
              {line.liushen && (
                <span className={`w-3 text-[10px] ${liushenColors[line.liushen] || 'text-white/60'}`}>
                  {line.liushen}
                </span>
              )}
              <span className="text-white/60 w-3">{line.liuqin}</span>
              <span
                className={`text-[10px] w-10 ${
                  line.wuxing === "金"
                    ? "text-amber-300"
                    : line.wuxing === "木"
                      ? "text-green-400"
                      : line.wuxing === "水"
                        ? "text-blue-400"
                        : line.wuxing === "火"
                          ? "text-red-400"
                          : "text-yellow-600"
                }`}
              >
                {line.dizhi}{line.wuxing}
              </span>
              {/* 卦象线 */}
              <div className="w-20 flex items-center justify-center">
                <YaoLine type={line.type === "阳" ? "yang" : "yin"} moving={line.moving} />
              </div>
              {/* 世应标记（在卦象线之后） */}
              <span className="text-white/40 text-[10px] w-4">
                {line.marker || ""}
              </span>
              {/* 动爻标记（在世应之后） */}
              <span className="text-amber-400 text-[10px] w-4">
                {line.moving ? "○" : ""}
              </span>
            </div>

            {/* Right side - Biangua */}
            {liuyao.biangua && (
              <div className="flex items-center gap-1.5">
                {/* 卦象线 */}
                <div className="w-20 flex items-center justify-center">
                  <YaoLine type={liuyao.biangua.lines[i].type === "阳" ? "yang" : "yin"} />
                </div>
                {/* 动爻标记（在卦象线之后） */}
                <span className="text-amber-400 text-[10px] w-4">
                  {line.moving ? "○" : ""}
                </span>
                {/* 地支五行 + 六亲 */}
                <span
                  className={`text-[10px] w-10 ${
                    liuyao.biangua.lines[i].wuxing === "金"
                      ? "text-amber-300"
                      : liuyao.biangua.lines[i].wuxing === "木"
                        ? "text-green-400"
                        : liuyao.biangua.lines[i].wuxing === "水"
                          ? "text-blue-400"
                          : liuyao.biangua.lines[i].wuxing === "火"
                            ? "text-red-400"
                            : "text-yellow-600"
                  }`}
                >
                  {liuyao.biangua.lines[i].dizhi}{liuyao.biangua.lines[i].wuxing}
                </span>
                <span className="text-white/60 w-3">
                  {liuyao.biangua.lines[i].liuqin}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Labels */}
      <div className="flex justify-around mt-3 text-[10px] text-green-400">
        <span>本卦</span>
        {liuyao.biangua && <span>变卦</span>}
      </div>
    </div>
  );
}

function YaoLine({ type, moving }: { type: "yin" | "yang"; moving?: boolean }) {
  if (type === "yang") {
    return (
      <div
        className={`w-12 h-1.5 rounded-full ${
          moving
            ? "bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.5)]"
            : "bg-white/60"
        }`}
      />
    );
  }
  return (
    <div className="w-12 flex justify-between">
      <div
        className={`w-5 h-1.5 rounded-full ${
          moving
            ? "bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.5)]"
            : "bg-white/60"
        }`}
      />
      <div
        className={`w-5 h-1.5 rounded-full ${
          moving
            ? "bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.5)]"
            : "bg-white/60"
        }`}
      />
    </div>
  );
}

function MeihuaModule({
  meihua,
  tokenName,
}: {
  meihua: DivinationData["meihua"];
  tokenName: string;
}) {
  // 八卦编号对应的阴阳爱（从下往上）
  // 1:乾☰ 2:兌☱ 3:离☲ 4:震☳ 5:巽☴ 6:坎☵ 7:艮☶ 8:坤☷
  const BAGUA_LINES: Record<number, ('yang' | 'yin')[]> = {
    1: ['yang', 'yang', 'yang'], // 乾 ☰
    2: ['yin', 'yang', 'yang'],  // 兌 ☱
    3: ['yang', 'yin', 'yang'],  // 离 ☲
    4: ['yin', 'yin', 'yang'],   // 震 ☳
    5: ['yang', 'yang', 'yin'],  // 巽 ☴
    6: ['yin', 'yang', 'yin'],   // 坎 ☵
    7: ['yang', 'yin', 'yin'],   // 艮 ☶
    8: ['yin', 'yin', 'yin'],    // 坤 ☷
  };

  // 根据上下卦编号生成完整的六爱卦象
  const renderHexagram = (gua: { upper: number; lower: number; name: string; wuxing: string }, showTiYong: boolean = false) => {
    const upperLines = BAGUA_LINES[gua.upper] || ['yang', 'yang', 'yang'];
    const lowerLines = BAGUA_LINES[gua.lower] || ['yang', 'yang', 'yang'];
    // 从下往上排列：下卦三爱 + 上卦三爱
    const allLines = [...lowerLines, ...upperLines];

    return (
      <div className="flex items-center gap-1">
        {/* 体用标记（只在本卦显示） */}
        {showTiYong && (
          <div className="flex flex-col gap-0.5 text-[8px] mr-1">
            {/* 上卦三爱：体 */}
            <div className="h-[2px] flex items-center">
              <span className="text-cyan-400">体</span>
            </div>
            <div className="h-[2px]" />
            <div className="h-[2px]" />
            {/* 下卦三爱：用 */}
            <div className="h-[2px] flex items-center">
              <span className="text-pink-400">用</span>
            </div>
            <div className="h-[2px]" />
            <div className="h-[2px]" />
          </div>
        )}
        
        {/* 卦象线 */}
        <div className="flex flex-col gap-0.5">
          {allLines.map((lineType, i) => (
            <div key={i} className="flex justify-center">
              {lineType === 'yang' ? (
                <div className="w-10 h-0.5 bg-white/70" />
              ) : (
                <div className="flex gap-1">
                  <div className="w-4.5 h-0.5 bg-white/70" />
                  <div className="w-4.5 h-0.5 bg-white/70" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="p-3 space-y-3">
      <div className="text-center">
        <span className="text-white font-medium">🌸 梅花易数</span>
      </div>

      {/* 五个卦象布局 */}
      <div className="grid grid-cols-5 gap-2 text-[9px]">
        {/* 本卦 */}
        <div className="flex flex-col items-center gap-1">
          <span className="text-red-400 font-medium">【本卦】</span>
          <span className="text-white/80">{meihua.bengua.name}</span>
          <span className="text-red-400">({meihua.bengua.lowerGuaName})</span>
          {renderHexagram(meihua.bengua, true)}
        </div>

        {/* 互卦 */}
        <div className="flex flex-col items-center gap-1">
          <span className="text-cyan-400 font-medium">【互卦】</span>
          <span className="text-white/80">{meihua.hugua.name}</span>
          <span className="text-white/60">({meihua.hugua.lowerGuaName})</span>
          {renderHexagram(meihua.hugua)}
        </div>

        {/* 变卦 */}
        <div className="flex flex-col items-center gap-1">
          <span className="text-cyan-400 font-medium">【变卦】</span>
          <span className="text-white/80">{meihua.biangua.name}</span>
          <span className="text-white/60">({meihua.biangua.lowerGuaName})</span>
          {renderHexagram(meihua.biangua)}
        </div>

        {/* 错卦 */}
        <div className="flex flex-col items-center gap-1">
          <span className="text-cyan-400 font-medium">【错卦】</span>
          <span className="text-white/80">{meihua.cuogua.name}</span>
          <span className="text-white/60">({meihua.cuogua.lowerGuaName})</span>
          {renderHexagram(meihua.cuogua)}
        </div>

        {/* 综卦 */}
        <div className="flex flex-col items-center gap-1">
          <span className="text-cyan-400 font-medium">【综卦】</span>
          <span className="text-white/80">{meihua.zonggua.name}</span>
          <span className="text-white/60">({meihua.zonggua.lowerGuaName})</span>
          {renderHexagram(meihua.zonggua)}
        </div>
      </div>
    </div>
  );
}

function TarotModule({ cards }: { cards: TarotCard[] }) {
  const tarotSymbols: Record<string, string> = {
    愚者: "🤹",
    魔术师: "🎩",
    女祭司: "📖",
    女皇: "👑",
    皇帝: "⚔️",
    教皇: "🙏",
    恋人: "💕",
    战车: "🛞",
    力量: "💪",
    隐者: "🏜️",
    命运之轮: "🎡",
    正义: "⚖️",
    倒吊人: "🙃",
    死神: "💀",
    节制: "⚗️",
    恶魔: "😈",
    塔: "🏚️",
    星星: "⭐",
    月亮: "🌙",
    太阳: "☀️",
    审判: "📯",
    世界: "🌍",
  };

  return (
    <div className="space-y-3">
      <div className="text-center px-3 pt-3">
        <span className="text-white font-medium">🔮 塔罗牌</span>
      </div>

      <div className="grid grid-cols-3 gap-2 px-3">
        {cards.map((card, i) => (
          <div
            key={i}
            className="bg-gradient-to-br from-amber-900/20 to-amber-950/40 border border-amber-700/30 rounded-lg p-3 text-center"
          >
            <div className="text-4xl mb-2">
              {tarotSymbols[card.name_cn] || "🃏"}
            </div>
            <div className="text-[10px] text-white/60 mb-1">
              {card.name_en}
            </div>
            <div
              className={`text-xs font-medium ${
                card.orientation === "正位" ? "text-green-400" : "text-red-400"
              }`}
            >
              {card.orientation}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AstroDiceModule({ dice }: { dice: DivinationData["dice"] }) {
  return (
    <div className="p-3 space-y-3">
      <div className="text-center">
        <span className="text-white font-medium">🎲 占星骰子</span>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
        <div>
          <div className="text-white/60 mb-1">行星</div>
          <div className="text-cyan-400 font-medium">{dice.planet.name_cn}</div>
        </div>
        <div>
          <div className="text-white/60 mb-1">星座</div>
          <div className="text-green-400 font-medium">{dice.zodiac.name_cn}</div>
        </div>
        <div>
          <div className="text-white/60 mb-1">宫位</div>
          <div className="text-purple-400 font-medium">{dice.house.name_cn}</div>
        </div>
      </div>

      <p className="text-[10px] text-white/60 leading-relaxed">
        {dice.interpretation}
      </p>
    </div>
  );
}

function ScoreSummary({ scores }: { scores: DivinationData["scores"] }) {
  const getLevelColor = (level: string) => {
    if (level === "大吉") return "text-green-400";
    if (level === "吉") return "text-green-400";
    if (level === "中平") return "text-yellow-400";
    if (level === "凶") return "text-orange-400";
    return "text-red-400";
  };

  const getCircleColor = (level: string) => {
    if (level === "大吉") return "#4ade80"; // green-400
    if (level === "吉") return "#22d3ee"; // cyan-400
    if (level === "中平") return "#facc15"; // yellow-400
    if (level === "凶") return "#fb923c"; // orange-400
    return "#f87171"; // red-400
  };

  const percentage = scores.total_score;
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="space-y-3">
      <div className="text-center px-3 pt-3">
        <span className="text-white font-medium">综合评分</span>
      </div>

      <div className="text-center px-3">
        {/* 圆环进度条 */}
        <div className="relative inline-flex items-center justify-center mb-4">
          <svg width="180" height="180" className="transform -rotate-90">
            {/* 背景圆环 */}
            <circle
              cx="90"
              cy="90"
              r={radius}
              stroke="rgba(255, 255, 255, 0.1)"
              strokeWidth="12"
              fill="none"
            />
            {/* 进度圆环 */}
            <circle
              cx="90"
              cy="90"
              r={radius}
              stroke={getCircleColor(scores.level)}
              strokeWidth="12"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-out"
              style={{
                filter: `drop-shadow(0 0 8px ${getCircleColor(scores.level)})`,
              }}
            />
          </svg>
          {/* 中心文字 */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-cyan-400">
              {scores.total_score}
            </div>
            <div
              className={`text-2xl font-bold mt-1 ${getLevelColor(scores.level)}`}
            >
              {scores.level}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2 px-3 pb-3 text-[10px] text-center">
        <div>
          <div className="text-white/60 mb-1">卦象评分</div>
          <div className="text-white font-mono">
            {scores.individual_scores.liuyao.score}
          </div>
          <div className={getLevelColor(scores.individual_scores.liuyao.level)}>
            ({scores.individual_scores.liuyao.level})
          </div>
        </div>
        <div>
          <div className="text-white/60 mb-1">塔罗评分</div>
          <div className="text-white font-mono">
            {scores.individual_scores.tarot.score}
          </div>
          <div className={getLevelColor(scores.individual_scores.tarot.level)}>
            ({scores.individual_scores.tarot.level})
          </div>
        </div>
        <div>
          <div className="text-white/60 mb-1">梅花评分</div>
          <div className="text-white font-mono">
            {scores.individual_scores.meihua.score}
          </div>
          <div
            className={getLevelColor(scores.individual_scores.meihua.level)}
          >
            ({scores.individual_scores.meihua.level})
          </div>
        </div>
        <div>
          <div className="text-white/60 mb-1">骰子评分</div>
          <div className="text-white font-mono">
            {scores.individual_scores.dice.score}
          </div>
          <div className={getLevelColor(scores.individual_scores.dice.level)}>
            ({scores.individual_scores.dice.level})
          </div>
        </div>
      </div>
    </div>
  );
}

// ========== 辅助函数 ==========

function generateCandlesticks() {
  const candles = [];
  let price = 40;
  for (let i = 0; i < 40; i++) {
    const bullish = Math.random() > 0.45;
    const change = Math.random() * 15;
    const open = price;
    const close = bullish ? price + change : price - change;
    const high = Math.max(open, close) - Math.random() * 5;
    const low = Math.min(open, close) + Math.random() * 5;
    candles.push({
      x: 10 + i * 8.5,
      open: Math.max(5, Math.min(75, open)),
      close: Math.max(5, Math.min(75, close)),
      high: Math.max(5, Math.min(75, high)),
      low: Math.max(5, Math.min(75, low)),
      bullish,
    });
    price = close;
  }
  return candles;
}

function generateVolume() {
  return Array.from({ length: 40 }, (_, i) => ({
    x: 10 + i * 8.5,
    height: 5 + Math.random() * 20,
    bullish: Math.random() > 0.45,
  }));
}
