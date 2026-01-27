import { motion } from "framer-motion";
import { useEffect, useState } from "react";

interface ScoreGaugeProps {
  score: number;
  level: string;
  delay?: number;
}

export default function ScoreGauge({
  score,
  level,
  delay = 0,
}: ScoreGaugeProps) {
  const [displayScore, setDisplayScore] = useState(0);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    const increment = score / 40; // 动画时长 40 帧

    interval = setInterval(() => {
      setDisplayScore((prev) => {
        const next = prev + increment;
        return next >= score ? score : next;
      });
    }, 20);

    return () => clearInterval(interval);
  }, [score]);

  const getLevelColor = (level: string) => {
    const colors: { [key: string]: string } = {
      大吉: "from-green-400 to-cyan-400",
      吉: "from-green-400 to-green-600",
      中平: "from-yellow-400 to-yellow-600",
      凶: "from-orange-400 to-red-400",
      大凶: "from-red-500 to-red-700",
    };
    return colors[level] || "from-gray-400 to-gray-600";
  };

  const getLevelTextColor = (level: string) => {
    const colors: { [key: string]: string } = {
      大吉: "text-green-400",
      吉: "text-green-400",
      中平: "text-yellow-400",
      凶: "text-orange-400",
      大凶: "text-red-500",
    };
    return colors[level] || "text-gray-400";
  };

  const percentage = (displayScore / 100) * 100;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, delay }}
      className="card-glow rounded-lg p-8 backdrop-blur-sm text-center"
    >
      <h3 className="text-2xl font-bold glow-text mb-6">综合评分</h3>

      {/* 圆形进度条 */}
      <div className="relative w-48 h-48 mx-auto mb-6">
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 200 200">
          {/* 背景圆 */}
          <circle
            cx="100"
            cy="100"
            r="90"
            fill="none"
            stroke="#333333"
            strokeWidth="8"
          />
          {/* 进度圆 */}
          <motion.circle
            cx="100"
            cy="100"
            r="90"
            fill="none"
            stroke="#00ff00"
            strokeWidth="8"
            strokeDasharray={`${2 * Math.PI * 90}`}
            strokeDashoffset={`${2 * Math.PI * 90 * (1 - percentage / 100)}`}
            strokeLinecap="round"
            transition={{ duration: 0.8, delay }}
            filter="url(#glow)"
          />
          <defs>
            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
        </svg>

        {/* 中心文本 */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: delay + 0.3 }}
            className="text-center"
          >
            <div className="text-5xl font-bold glow-text">
              {Math.round(displayScore)}
            </div>
            <div className="text-sm text-muted-foreground mt-2">/100</div>
          </motion.div>
        </div>
      </div>

      {/* 等级显示 */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: delay + 0.4 }}
        className="mt-6"
      >
        <div className={`text-3xl font-bold ${getLevelTextColor(level)}`}>
          {level}
        </div>
        <div className="text-sm text-muted-foreground mt-2">
          {level === "大吉" && "极其看好，强烈建议"}
          {level === "吉" && "看好，可以考虑"}
          {level === "中平" && "持平，需要谨慎"}
          {level === "凶" && "看衰，建议回避"}
          {level === "大凶" && "极其看衰，强烈回避"}
        </div>
      </motion.div>

      {/* 进度条 */}
      <div className="mt-6 w-full bg-muted rounded-full h-2 overflow-hidden">
        <motion.div
          className={`h-full bg-gradient-to-r ${getLevelColor(level)}`}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 1, delay: delay + 0.2 }}
        />
      </div>
    </motion.div>
  );
}
