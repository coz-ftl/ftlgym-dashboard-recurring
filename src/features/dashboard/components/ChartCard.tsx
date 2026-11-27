type ChartCardProps = {
  title: string;
  subtitle: string;
  /** Shown instead of the chart when there is nothing to draw for the current filters. */
  isEmpty?: boolean;
  children: React.ReactNode;
};

export function ChartCard({ title, subtitle, isEmpty = false, children }: ChartCardProps) {
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-xl border border-line bg-white px-[22px] py-5">
      <div className="flex flex-wrap justify-between gap-2">
        <h2 className="m-0 text-base font-bold">{title}</h2>
        <span className="text-xs text-slate">{subtitle}</span>
      </div>
      {isEmpty ? (
        <div className="flex h-[220px] items-center justify-center rounded-lg bg-canvas text-[13px] text-slate">
          No charges for this selection
        </div>
      ) : (
        children
      )}
    </section>
  );
}
