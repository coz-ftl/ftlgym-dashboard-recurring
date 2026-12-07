import { NavPageHeader } from "@/components/ui/PageHeader";
import { NotificationsView } from "@/features/notifications/components/NotificationsView";

export default function NotificationsPage() {
  return (
    <div className="flex flex-col gap-5">
      <NavPageHeader id="notifications" />
      <NotificationsView />
    </div>
  );
}
