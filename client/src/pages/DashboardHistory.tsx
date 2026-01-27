import DashboardLayout from "@/components/DashboardLayout";
import History from "./History";

export default function DashboardHistory() {
  return (
    <DashboardLayout>
      <div className="-m-6">
        {/* 移除DashboardLayout的padding，让History组件占据全部空间 */}
        <History />
      </div>
    </DashboardLayout>
  );
}
