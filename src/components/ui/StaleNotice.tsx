/** Shown above a list when the newest refresh failed and an older copy is on screen. */
export function StaleNotice({ fetchedAt, error }: { fetchedAt: number; error: string }) {
  const time = new Date(fetchedAt).toLocaleString("en-GB", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  return (
    <div role="status" className="rounded-xl border border-warning/30 bg-warning-bg px-4 py-3 text-[13px] text-warning">
      Showing data from {time} WIB. The latest refresh failed: {error}
    </div>
  );
}
