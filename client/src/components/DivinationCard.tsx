import { motion } from "framer-motion";
import { ReactNode } from "react";

interface DivinationCardProps {
  title: string;
  children: ReactNode;
  icon?: ReactNode;
  delay?: number;
  className?: string;
}

export default function DivinationCard({
  title,
  children,
  icon,
  delay = 0,
  className = "",
}: DivinationCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className={`card-glow rounded-lg p-6 backdrop-blur-sm ${className}`}
    >
      <div className="flex items-center gap-3 mb-4">
        {icon && <div className="text-2xl">{icon}</div>}
        <h3 className="text-xl font-bold glow-text">{title}</h3>
      </div>
      <div className="text-foreground/90">{children}</div>
    </motion.div>
  );
}
