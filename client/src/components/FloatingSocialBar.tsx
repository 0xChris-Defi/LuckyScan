import { motion } from "framer-motion";
import { Twitter, Send, Github } from "lucide-react";

interface SocialLink {
  icon: React.ReactNode;
  label: string;
  href: string;
  color: string;
}

const socialLinks: SocialLink[] = [
  {
    icon: <Twitter className="w-5 h-5" />,
    label: "X / Twitter",
    href: "https://twitter.com/luckyscan",
    color: "hover:text-[#1DA1F2]",
  },
  {
    icon: <Send className="w-5 h-5" />,
    label: "Telegram",
    href: "https://t.me/luckyscan",
    color: "hover:text-[#0088cc]",
  },
  {
    icon: <Github className="w-5 h-5" />,
    label: "GitHub",
    href: "https://github.com/luckyscan",
    color: "hover:text-[#00ff88]",
  },
];

export default function FloatingSocialBar() {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, delay: 0.8 }}
      className="fixed right-6 top-1/2 -translate-y-1/2 z-50 hidden lg:block"
    >
      <div className="flex flex-col gap-4 bg-black/80 backdrop-blur-sm border border-[#00ff88]/20 rounded-full p-3 shadow-lg shadow-[#00ff88]/10">
        {socialLinks.map((link, index) => (
          <motion.a
            key={index}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className={`group relative flex items-center justify-center w-12 h-12 rounded-full bg-black/50 border border-[#00ff88]/30 text-[#00ff88] transition-all duration-300 ${link.color} hover:border-current hover:shadow-lg hover:shadow-current/30 hover:scale-110`}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
          >
            {link.icon}
            
            {/* Tooltip */}
            <span className="absolute right-full mr-3 px-3 py-1.5 bg-black/90 border border-[#00ff88]/30 rounded-lg text-sm text-[#00ff88] whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
              {link.label}
            </span>
          </motion.a>
        ))}
      </div>
    </motion.div>
  );
}
