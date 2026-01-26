import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  ResponsiveContainer,
} from "recharts";

interface TokenData {
  tokenSymbol: string;
  finalScore: number;
  liuyaoScore: number;
  meihuaScore: number;
  tarotScore: number;
  diceScore: number;
  level: string;
}

interface RadarComparisonProps {
  tokens: TokenData[];
  title?: string;
  showTable?: boolean;
}

const COLORS = ["#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

const getLevelColor = (level: string) => {
  if (level === "大吉") return "text-green-400";
  if (level === "吉") return "text-green-400";
  if (level === "中平") return "text-yellow-400";
  if (level === "凶") return "text-orange-400";
  return "text-red-400";
};

export default function RadarComparison({ tokens, title = "四维评分对比", showTable = true }: RadarComparisonProps) {
  // 准备雷达图数据
  const radarData = tokens.map((token) => ({
    name: token.tokenSymbol,
    六爻: token.liuyaoScore,
    梅花: token.meihuaScore,
    塔罗: token.tarotScore,
    骰子: token.diceScore,
  }));

  // 转换数据格式以适配RadarChart
  const chartData = radarData[0]
    ? Object.keys(radarData[0])
        .filter((k) => k !== "name")
        .map((key) => {
          const dataPoint: Record<string, any> = { subject: key };
          radarData.forEach((item) => {
            if (item.name) {
              dataPoint[item.name] = item[key as keyof typeof item];
            }
          });
          return dataPoint;
        })
    : [];

  return (
    <div className="space-y-6">
      {/* 雷达图 */}
      <div className="card-glow rounded-lg p-6 backdrop-blur-sm border border-border/50">
        <h3 className="text-lg font-bold text-white mb-4">{title}</h3>
        <ResponsiveContainer width="100%" height={400}>
          <RadarChart data={chartData}>
            <PolarGrid stroke="#444" />
            <PolarAngleAxis dataKey="subject" tick={{ fill: "#888", fontSize: 12 }} />
            <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: "#888", fontSize: 10 }} />
            {radarData.map((item, index) =>
              item.name ? (
                <Radar
                  key={item.name}
                  name={item.name}
                  dataKey={item.name}
                  stroke={COLORS[index % COLORS.length]}
                  fill={COLORS[index % COLORS.length]}
                  fillOpacity={0.3}
                />
              ) : null
            )}
            <Legend wrapperStyle={{ color: "#fff" }} />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      {/* 详细对比表格 */}
      {showTable && (
        <div className="card-glow rounded-lg p-6 backdrop-blur-sm border border-border/50 overflow-x-auto">
          <h3 className="text-lg font-bold text-white mb-4">详细对比</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/30">
                <th className="text-left py-2 text-muted-foreground">代币</th>
                <th className="text-center py-2 text-muted-foreground">综合评分</th>
                <th className="text-center py-2 text-muted-foreground">六爻</th>
                <th className="text-center py-2 text-muted-foreground">梅花</th>
                <th className="text-center py-2 text-muted-foreground">塔罗</th>
                <th className="text-center py-2 text-muted-foreground">骰子</th>
                <th className="text-center py-2 text-muted-foreground">评级</th>
              </tr>
            </thead>
            <tbody>
              {tokens.map((token, index) => (
                <tr key={token.tokenSymbol} className="border-b border-border/20">
                  <td className="py-3 flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    />
                    <span className="text-white font-bold">{token.tokenSymbol}</span>
                  </td>
                  <td className="text-center text-cyan-400 font-bold">{token.finalScore}</td>
                  <td className="text-center text-white">{token.liuyaoScore}</td>
                  <td className="text-center text-white">{token.meihuaScore}</td>
                  <td className="text-center text-white">{token.tarotScore}</td>
                  <td className="text-center text-white">{token.diceScore}</td>
                  <td className={`text-center font-bold ${getLevelColor(token.level)}`}>
                    {token.level}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
