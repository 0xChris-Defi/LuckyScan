import { Twitter, Send, Github } from "lucide-react";
import { SOCIAL_LINKS } from "@/constants/socials";

export default function BottomSocialBar() {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-black/60 backdrop-blur-sm border-t border-[#00ff88]/10">
      <div className="container py-2 flex items-center justify-center gap-6">
        <a
          href={SOCIAL_LINKS.twitter}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#00ff88]/50 hover:text-[#00ff88] transition-colors"
          aria-label="X / Twitter"
        >
          <Twitter className="w-4 h-4" />
        </a>
        <a
          href={SOCIAL_LINKS.telegram}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#00ff88]/50 hover:text-[#00ff88] transition-colors"
          aria-label="Telegram"
        >
          <Send className="w-4 h-4" />
        </a>
        <a
          href={SOCIAL_LINKS.github}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#00ff88]/50 hover:text-[#00ff88] transition-colors"
          aria-label="GitHub"
        >
          <Github className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
}
