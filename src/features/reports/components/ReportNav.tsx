import type { ReportDefinition } from "../types";

type Props = {
  reports: ReportDefinition[];
  selectedId: string;
  onSelect: (id: string) => void;
};

/** Left-hand list of available reports. */
export function ReportNav({ reports, selectedId, onSelect }: Props) {
  return (
    <nav
      aria-label="Reports"
      className="flex w-60 shrink-0 flex-col gap-0.5 rounded-xl border border-line bg-white p-2"
    >
      {reports.map((report) => {
        const active = report.id === selectedId;
        return (
          <button
            key={report.id}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(report.id)}
            className={`min-h-10 rounded-lg border-0 px-3 text-left text-[13px] ${
              active
                ? "bg-blue-50 font-bold text-navy-900"
                : "bg-transparent font-medium text-heading hover:bg-field-bg"
            }`}
          >
            {report.name}
          </button>
        );
      })}
    </nav>
  );
}
