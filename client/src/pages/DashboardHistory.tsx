import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import { History } from "lucide-react";

export default function DashboardHistory() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">历史记录</h1>
          <p className="text-muted-foreground">
            浏览您的查询历史和趋势
          </p>
        </div>

        <Card className="p-6">
          <div className="text-center py-12 text-muted-foreground">
            <History className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>暂无历史记录</p>
            <p className="text-sm mt-2">
              您的查询历史将显示在这里
            </p>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
