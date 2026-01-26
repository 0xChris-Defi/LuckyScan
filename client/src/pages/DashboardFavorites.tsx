import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Star } from "lucide-react";

export default function DashboardFavorites() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">收藏夹</h1>
          <p className="text-muted-foreground">
            管理您收藏的代币
          </p>
        </div>

        <Card className="p-6">
          <div className="text-center py-12 text-muted-foreground">
            <Star className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>暂无收藏</p>
            <p className="text-sm mt-2">
              在分析报告中点击收藏按钮，代币将显示在这里
            </p>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
