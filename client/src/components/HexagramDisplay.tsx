import { motion } from "framer-motion";

interface YaoLine {
  position: string;
  type: "阳" | "阴";
  moving: boolean;
  liuqin: string;
  wuxing: string;
  marker?: string;
}

interface HexagramDisplayProps {
  name: string;
  lines: YaoLine[];
  delay?: number;
}

export default function HexagramDisplay({
  name,
  lines,
  delay = 0,
}: HexagramDisplayProps) {
  const renderYaoLine = (line: YaoLine, index: number) => {
    const isYang = line.type === "阳";
    const lineSymbol = isYang ? "━━━" : "━ ━";
    const color = line.moving ? "text-yellow-400" : "text-green-400";

    return (
      <motion.div
        key={index}
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, delay: delay + index * 0.1 }}
        className="flex items-center justify-between py-3 px-4 border-b border-border/50 hover:bg-muted/30 transition-colors"
      >
        <div className="flex items-center gap-4 flex-1">
          <span className="text-sm font-mono text-muted-foreground w-8">
            {line.position}爻
          </span>
          <span className={`font-mono text-lg ${color}`}>{lineSymbol}</span>
          {line.moving && (
            <span className="text-xs px-2 py-1 bg-yellow-400/20 text-yellow-400 rounded">
              动爻
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-accent">{line.liuqin}</span>
          <span className="text-secondary">{line.wuxing}</span>
          {line.marker && (
            <span className="text-purple-400 font-bold">{line.marker}</span>
          )}
        </div>
      </motion.div>
    );
  };

  return (
    <div className="space-y-4">
      <motion.h3
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, delay }}
        className="text-2xl font-bold glow-text"
      >
        {name}
      </motion.h3>
      <div className="card-glow rounded-lg overflow-hidden backdrop-blur-sm">
        <div className="divide-y divide-border/50">
          {lines.map((line, index) => renderYaoLine(line, index))}
        </div>
      </div>
    </div>
  );
}
