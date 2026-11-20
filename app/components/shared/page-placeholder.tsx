import { PageHeader } from "~/components/shared/page-header"

type PagePlaceholderProps = {
  title: string
}

export function PagePlaceholder({ title }: PagePlaceholderProps) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 md:py-14">
      <PageHeader title={title} description="This page is coming soon." />
    </div>
  )
}
