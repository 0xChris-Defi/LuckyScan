import { motion } from "framer-motion";

interface TarotCard {
  name_cn: string;
  name_en: string;
  orientation: "正位" | "逆位";
  meaning: string;
  position: string;
}

interface TarotCardDisplayProps {
  cards: TarotCard[];
  delay?: number;
}

export default function TarotCardDisplay({
  cards,
  delay = 0,
}: TarotCardDisplayProps) {
  const getOrientationColor = (orientation: string) => {
    return orientation === "正位" ? "text-green-400" : "text-red-400";
  };

  const renderTarotSymbol = (name: string) => {
    // 简单的火柴人风格绘制
    const symbols: { [key: string]: string } = {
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

    return symbols[name] || "🃏";
  };

  return (
    <div className="space-y-6">
      <motion.h3
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, delay }}
        className="text-2xl font-bold glow-text"
      >
        塔罗牌解读
      </motion.h3>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cards.map((card, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, rotateY: 180 }}
            animate={{ opacity: 1, rotateY: 0 }}
            transition={{ duration: 0.6, delay: delay + index * 0.2 }}
            className="card-glow rounded-lg p-6 backdrop-blur-sm text-center"
          >
            <div className="text-5xl mb-4">{renderTarotSymbol(card.name_cn)}</div>
            <h4 className="text-lg font-bold text-accent mb-2">
              {card.name_cn}
            </h4>
            <p className="text-sm text-muted-foreground mb-3">{card.name_en}</p>
            <div
              className={`inline-block px-3 py-1 rounded text-sm font-mono mb-4 ${getOrientationColor(
                card.orientation
              )}`}
            >
              {card.orientation}
            </div>
            <p className="text-sm text-foreground/80">{card.meaning}</p>
            <p className="text-xs text-muted-foreground mt-4">
              {card.position}
            </p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
