import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon, PageHeader } from '#/components/page-header'

export const Route = createFileRoute('/_app/add')({
  head: () => ({ meta: [{ title: 'Add · Mana Duit?' }] }),
  component: () => (
    <>
      <PageHeader
        title="Add"
        description="Log a card, bank or cash payment, or money paid back."
      />
      <ComingSoon step="step 4 (quick-add and transactions)" />
    </>
  ),
})
