import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon, PageHeader } from '#/components/page-header'

export const Route = createFileRoute('/_app/recurring')({
  head: () => ({ meta: [{ title: 'Recurring · Mana Duit?' }] }),
  component: () => (
    <>
      <PageHeader
        title="Recurring"
        description="Subscriptions and bills that log themselves."
      />
      <ComingSoon step="step 6 (recurring entries)" />
    </>
  ),
})
