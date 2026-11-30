export type InfoRow = { label: string; value: string };

/** Card with a title and a list of label/value rows (like "Member information"). */
export function InfoCard({ title, rows }: { title: string; rows: InfoRow[] }) {
  return (
    <section className="flex flex-col rounded-xl border border-line bg-white px-5 py-[18px]">
      <h2 className="m-0 pb-2 text-[15px] font-bold">{title}</h2>
      <dl className="m-0 flex flex-col">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex justify-between gap-3 border-t border-line-soft py-[9px] text-[13px]"
          >
            <dt className="shrink-0 text-slate">{row.label}</dt>
            <dd className="m-0 min-w-0 text-right font-semibold [overflow-wrap:anywhere] tabular-nums">
              {row.value || "—"}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
