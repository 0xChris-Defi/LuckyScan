import { useState } from "react";

export interface Toast {
  title: string;
  description?: string;
  variant?: "default" | "destructive";
}

export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = (props: Toast) => {
    // 简单的console实现，后续可以集成shadcn/ui的toast组件
    console.log(`[Toast ${props.variant || 'default'}]`, props.title, props.description);
    
    // 可以在这里添加实际的toast显示逻辑
    setToasts((prev) => [...prev, props]);
    
    // 3秒后自动移除
    setTimeout(() => {
      setToasts((prev) => prev.slice(1));
    }, 3000);
  };

  return { toast, toasts };
}
