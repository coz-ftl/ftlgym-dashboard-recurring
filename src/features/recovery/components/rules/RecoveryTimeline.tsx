import { StatusPill } from "@/components/ui/StatusPill";
import type { TimelineNode, TimelineTone } from "../../rules";

const toneDot: Record<TimelineTone, string> = {
  warning: "bg-warning",
  info: "bg-info",
  danger: "bg-danger",
};

const toneRing: Record<TimelineTone, string> = {
  warning: "shadow-[0_0_0_4px_var(--color-warning-bg)]",
  info: "shadow-[0_0_0_4px_var(--color-info-bg)]",
  danger: "shadow-[0_0_0_4px_var(--color-danger-bg)]",
};

/** Visual schedule for one failed payment, built from the current recovery rules. */
export function RecoveryTimeline({
  nodes,
  graceEndDay,
  autoSuspend,
}: {
  nodes: TimelineNode[];
  graceEndDay: number;
  autoSuspend: boolean;
}) {

  // console.log({ nodes, graceEndDay });

  function subtractOneDay(dateString : string): string {
  const [day, month] = dateString.split(" ");

  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];

  const monthIndex = months.indexOf(month);

  // Use a fixed year for date calculation
  const date = new Date(2026, monthIndex, Number(day));

  date.setDate(date.getDate() - 1);

  return `${date.getDate()} ${months[date.getMonth()]}`;
}

  return (
    <section
      aria-label="Recovery timeline"
      className="flex flex-col gap-4 rounded-xl border border-line bg-white px-[22px] py-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 className="m-0 text-base leading-6 font-bold">Recovery timeline</h2>
          <p className="m-0 text-[13px] leading-5 text-slate">
            Example: the January payment fails on the 1 January run. December is already paid, so access is
            unaffected; grace runs from the due date (1 January) to {graceEndDay} January.
          </p>
        </div>
        <span className="inline-flex h-6 items-center rounded-md border border-dashed border-slate bg-white px-2 text-[11px] font-bold text-heading">
          A3 · Price protection kept during grace
        </span>
      </div>

      <div className="overflow-x-auto">
        <ol
          className="m-0 grid min-w-[840px] list-none gap-0 p-0"
          style={{ gridTemplateColumns: `repeat(${nodes.length}, minmax(118px, 1fr))` }}
        >
          {nodes.map((node, index) => (
            <li key={`${node.date}-${node.title}`} className="flex flex-col gap-1.5 pr-3">
              <div className="flex items-center">
                <span
                  aria-hidden="true"
                  className={`size-3.5 flex-none rounded-full ${toneDot[node.tone]} ${toneRing[node.tone]}`}
                />
                <span
                  aria-hidden="true"
                  className={`ml-2 h-0.5 flex-1 ${
                    index < nodes.length - 1 ? "bg-field-border" : "bg-transparent"
                  }`}
                />
              </div>
              <span className="pt-1 text-xs font-bold text-slate">
                {node.day} · {node.date}
              </span>
              <span className="text-sm font-bold">{node.title}</span>
              <span className="text-xs leading-4 text-slate">{node.description}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="flex flex-wrap gap-2">
        <StatusPill label={`Subscription: Active through ${subtractOneDay(nodes[nodes.length - 1].date)} `} tone="success" />
        <StatusPill label="Payment: Failed · Grace Period" tone="warning" />
        {autoSuspend && (
          <StatusPill label={`${nodes[nodes.length - 1].date}: Suspended if unpaid`} tone="danger" />
        )}
      </div>
    </section>
  );
}
