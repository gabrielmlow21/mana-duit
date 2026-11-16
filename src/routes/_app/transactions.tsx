import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon, PageHeader } from '#/components/page-header'

export const Route = createFileRoute('/_app/transactions')({
  head: () => ({ meta: [{ title: 'Spending · Mana Duit?' }] }),
  component: () => (
    <>
      <PageHeader title="Spending" description="Everything you've logged." />
      <ComingSoon step="step 4 (quick-add and transactions)" />
    </>
  ),
})
