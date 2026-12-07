import { NavPageHeader } from "@/components/ui/PageHeader";
import { SystemSettingsView } from "@/features/system-settings/components/SystemSettingsView";

export default function SystemSettingsPage() {
  return (
    <div className="flex flex-col gap-5">
      <NavPageHeader id="system-settings" />
      <SystemSettingsView />
    </div>
  );
}
