import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon, PageHeader } from '#/components/page-header'

export const Route = createFileRoute('/_app/')({
  component: HomePage,
})

function HomePage() {
  const { user } = Route.useRouteContext()

  return (
    <>
      <PageHeader
        title={`Hi, ${user.name}`}
        description="Your salary-spent bar and this cycle's summary will live here."
      />
      <ComingSoon step="step 5 (income, pay cycle and dashboard)" />
    </>
  )
}
