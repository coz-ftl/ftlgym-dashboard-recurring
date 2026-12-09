import { NavPageHeader } from "@/components/ui/PageHeader";
import { AuditLogView } from "@/features/audit-log/components/AuditLogView";

export default function AuditLogPage() {
  return (
    <div className="flex flex-col gap-5">
      <NavPageHeader id="audit-log" />
      <AuditLogView />
    </div>
  );
}
