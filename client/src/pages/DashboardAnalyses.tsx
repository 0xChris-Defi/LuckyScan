import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Activity } from "lucide-react";

export default function DashboardAnalyses() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">我的分析</h1>
          <p className="text-muted-foreground">
            查看您的所有历史分析记录
          </p>
        </div>

        <Card className="p-6">
          <div className="text-center py-12 text-muted-foreground">
            <Activity className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>暂无分析记录</p>
            <p className="text-sm mt-2">
              返回首页开始分析代币
            </p>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
