import type { Meta, StoryObj } from '@storybook/react-vite'
import { cycleFor, cycleProgress, previousCycle } from '#/lib/cycle'
import { entries, todayKey } from '#/stories/fixtures'
import { CategoryBreakdown } from './category-breakdown'
import { EntryRow } from './entry-row'
import { ListGroup } from './page-header'
import { SpentCard } from './spent-card'
import type { SpentCardData } from './spent-card'

const cycle = cycleFor(todayKey, 1)

const base: SpentCardData = {
  todayKey,
  cycleStartDay: 1,
  cycles: [cycle, previousCycle(cycle, 1)],
  cycle,
  isCurrent: true,
  progress: cycleProgress(cycle, todayKey),
  spentSen: 321_480,
  committedSen: 30_000,
  amountSen: 500_000,
  amountFrom: 'setting',
}

const meta = { title: 'Dashboard' } satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const SpentOnTrack: Story = {
  render: () => <SpentCard data={base} />,
}

export const SpentAhead: Story = {
  render: () => <SpentCard data={{ ...base, spentSen: 470_000 }} />,
}

export const SpentOver: Story = {
  render: () => (
    <SpentCard data={{ ...base, spentSen: 540_000, committedSen: 0 }} />
  ),
}

export const NoCycleAmount: Story = {
  render: () => (
    <SpentCard
      data={{ ...base, amountSen: 0, amountFrom: 'income', committedSen: 0 }}
    />
  ),
}

export const ByCategory: Story = {
  render: () => (
    <CategoryBreakdown
      categories={[
        { id: 'food', name: 'Food & Drinks', emoji: '🍜', spentSen: 112_040 },
        { id: 'groceries', name: 'Groceries', emoji: '🛒', spentSen: 84_215 },
        { id: 'bills', name: 'Bills', emoji: '🧾', spentSen: 68_900 },
        { id: 'transport', name: 'Transport', emoji: '🚗', spentSen: 56_325 },
      ]}
    />
  ),
}

export const ByCategoryWithRefund: Story = {
  render: () => (
    <CategoryBreakdown
      categories={[
        { id: 'food', name: 'Food & Drinks', emoji: '🍜', spentSen: 112_040 },
        { id: 'bills', name: 'Bills', emoji: '🧾', spentSen: 68_900 },
        { id: 'parking', name: 'Parking', emoji: '🅿️', spentSen: 300 },
        { id: 'shopping', name: 'Shopping', emoji: '🛍️', spentSen: -3_000 },
      ]}
    />
  ),
}

export const ByCategoryEmpty: Story = {
  render: () => <CategoryBreakdown categories={[]} />,
}

export const Rows: Story = {
  render: () => (
    <ListGroup>
      {entries.map((entry) => (
        <li key={entry.id}>
          <EntryRow entry={entry} todayKey={todayKey} />
        </li>
      ))}
    </ListGroup>
  ),
}
