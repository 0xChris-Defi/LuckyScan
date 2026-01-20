import { toast, Toaster } from "sonner";
import { Button } from "@/components/ui/button";

export default function ToastTest() {
  const handleClick = () => {
    toast.success("✅ 测试成功！", {
      description: "Toast通知正常工作",
    });
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <Toaster theme="dark" />
      <div className="text-center">
        <h1 className="text-2xl font-bold mb-4">Toast 测试页面</h1>
        <Button onClick={handleClick}>点击测试 Toast</Button>
      </div>
    </div>
  );
}
