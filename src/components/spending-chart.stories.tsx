import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { buildMonthChart } from '#/lib/spending'
import { formatRinggit } from '#/lib/money'
import { Button } from './ui/button'
import { SpendingChart } from './spending-chart'

// A made-up November: one expense a day of varying size, none on a few days.
const amounts = [
  1861, 17876, 4986, 1808, 25782, 4975, 29482, 1520, 6410, 5709, 22230, 0, 1526,
  0, 10317, 2996, 9844, 21906, 12341, 10108, 5076, 0, 25604, 4210, 10660, 1930,
]
const entries = amounts.flatMap((amountSen, i) =>
  amountSen > 0
    ? [
        {
          kind: 'expense' as const,
          amountSen,
          at: Date.parse(
            `2026-11-${String(i + 1).padStart(2, '0')}T12:00:00+08:00`,
          ),
          status: 'confirmed' as const,
          note: null,
          category: { id: 'food' },
        },
      ]
    : [],
)
const chart = buildMonthChart(entries, '2026-11', '2026-11-26')

const meta = { title: 'Spending/Chart' } satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const Month: Story = {
  render: function Render() {
    const [picked, setPicked] = useState<string | null>(null)
    return (
      <SpendingChart
        title="November 2026"
        total={`${formatRinggit(chart.totalSen)} spent this month`}
        chart={chart}
        todayKey="2026-11-26"
        pickedDay={picked}
        onPick={(key) => setPicked(picked === key ? null : key)}
        previous={
          <Button variant="ghost" size="icon-sm" aria-label="Previous month">
            <ChevronLeft />
          </Button>
        }
        next={
          <Button
            variant="ghost"
            size="icon-sm"
            disabled
            aria-label="Next month"
          >
            <ChevronRight />
          </Button>
        }
      />
    )
  },
}
