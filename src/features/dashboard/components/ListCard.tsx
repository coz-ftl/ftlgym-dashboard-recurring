import Link from "next/link";

type ListCardProps = {
  title: string;
  linkLabel: string;
  href: string;
  /** Text shown instead of the rows when there is nothing to list. */
  emptyText?: string;
  children?: React.ReactNode;
};

/** Card with a title, a link to the full page, and a list of rows below. */
export function ListCard({ title, linkLabel, href, emptyText, children }: ListCardProps) {
  return (
    <section className="flex min-w-0 flex-col rounded-xl border border-line bg-white">
      <div className="flex items-center justify-between gap-2 px-5 pt-[18px] pb-2.5">
        <h2 className="m-0 text-base font-bold">{title}</h2>
        <Link href={href} className="text-[13px] font-semibold text-blue-600 hover:underline">
          {linkLabel}
        </Link>
      </div>
      {emptyText ? (
        <p className="m-0 border-t border-line-soft px-5 py-6 text-center text-[13px] text-slate">{emptyText}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col p-0">{children}</ul>
      )}
    </section>
  );
}
