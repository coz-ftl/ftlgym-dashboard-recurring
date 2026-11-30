import type { TimelineEvent, TimelineTone } from "../timeline";

const dotClass: Record<TimelineTone, string> = {
  success: "bg-success",
  warning: "bg-gold-400",
  info: "bg-blue-600",
  neutral: "bg-slate",
};

export function ActivityTimeline({ events }: { events: TimelineEvent[] }) {
  return (
    <aside
      aria-label="Activity timeline"
      className="flex min-w-0 flex-[1_1_340px] flex-col gap-1 rounded-xl border border-line bg-white px-5 py-[18px]"
    >
      <h2 className="m-0 mb-2 text-[15px] font-bold">Activity timeline</h2>
      {events.length === 0 ? (
        <p className="m-0 text-[13px] text-slate">No dates are recorded for this subscription yet.</p>
      ) : (
        <ol className="m-0 flex list-none flex-col p-0">
          {events.map((event, index) => (
            <li key={`${event.title}-${index}`} className="grid grid-cols-[14px_minmax(0,1fr)] gap-3 py-2">
              <span aria-hidden="true" className={`mt-[5px] size-2.5 rounded-full ${dotClass[event.tone]}`} />
              <div className="flex flex-col gap-0.5">
                <span className="text-[13px] font-bold">{event.title}</span>
                <span className="text-xs leading-4 text-slate">{event.description}</span>
                <span className="text-[11px] text-slate">{event.when}</span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </aside>
  );
}
