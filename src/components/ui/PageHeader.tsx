import { getNavItem } from "@/config/navigation";

type PageHeaderProps = { title: string; description: string };

export function PageHeader({ title, description }: PageHeaderProps) {
  return (
    <div className="flex max-w-[680px] flex-col gap-1.5">
      <h1 className="m-0 text-2xl leading-8 font-bold">{title}</h1>
      <p className="m-0 text-sm leading-[22px] text-slate">{description}</p>
    </div>
  );
}

/** Header for a sidebar page, using the title/description from the navigation config. */
export function NavPageHeader({ id }: { id: string }) {
  const { title, description } = getNavItem(id);
  return <PageHeader title={title} description={description} />;
}
