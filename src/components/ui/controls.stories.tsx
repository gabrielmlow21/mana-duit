import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { categories } from '#/stories/fixtures'
import { CheckboxLabel } from './checkbox'
import { ChoiceGrid } from './choice-grid'
import { Field, Fieldset } from './field'
import { Input } from './input'
import { RadioCards } from './radio'
import { Select } from './select'
import { UnderlineTabs } from './tabs'

const meta = { title: 'UI/Controls' } satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const Tabs: Story = {
  render: function Render() {
    const [value, setValue] = useState<'spent' | 'received'>('spent')
    return (
      <UnderlineTabs
        label="Spent or received"
        value={value}
        onValueChange={setValue}
        options={[
          { value: 'spent', label: 'Spent', icon: <ArrowUp /> },
          { value: 'received', label: 'Received', icon: <ArrowDown /> },
        ]}
      />
    )
  },
}

export const CategoryGrid: Story = {
  render: function Render() {
    const [value, setValue] = useState<string | null>('food')
    return (
      <Fieldset legend="Category">
        <ChoiceGrid
          label="Category"
          choices={categories.map((c) => ({
            value: c.id,
            label: c.name,
            emoji: c.emoji,
          }))}
          value={value}
          onValueChange={setValue}
        />
      </Fieldset>
    )
  },
}

export const MoneyInGrid: Story = {
  render: function Render() {
    const [value, setValue] = useState<string | null>('salary')
    return (
      <Fieldset legend="From">
        <ChoiceGrid
          label="From"
          tone="in"
          choices={[
            { value: 'salary', label: 'Salary', emoji: '💼' },
            { value: 'other', label: 'Other income', emoji: '🎁' },
            { value: 'refund', label: 'Refund', emoji: '↩️' },
          ]}
          value={value}
          onValueChange={setValue}
        />
      </Fieldset>
    )
  },
}

export const TextField: Story = {
  render: () => (
    <div className="flex max-w-sm flex-col gap-5">
      <Field label="Note">
        <Input className="h-10" placeholder="Optional, e.g. lunch with team" />
      </Field>
      <Field label="Password" hint="At least 8 characters.">
        <Input type="password" />
      </Field>
      <Field label="Email" error="Check the email">
        <Input type="email" defaultValue="not-an-email" />
      </Field>
    </div>
  ),
}

export const RepeatControls: Story = {
  render: function Render() {
    const [repeat, setRepeat] = useState(true)
    const [frequency, setFrequency] = useState('month')
    return (
      <div className="flex flex-wrap items-center gap-4">
        <CheckboxLabel checked={repeat} onCheckedChange={setRepeat}>
          Repeat
        </CheckboxLabel>
        {repeat && (
          <Select
            label="How often"
            className="w-40"
            value={frequency}
            onValueChange={setFrequency}
            items={[
              { value: 'week', label: 'Every week' },
              { value: 'month', label: 'Every month' },
              { value: 'year', label: 'Every year' },
              { value: 'custom', label: 'Custom…' },
            ]}
          />
        )}
      </div>
    )
  },
}

export const CycleRadios: Story = {
  render: function Render() {
    const [value, setValue] = useState<'calendar' | 'set-day'>('calendar')
    return (
      <div className="max-w-lg">
        <RadioCards
          label="Cycle"
          value={value}
          onValueChange={setValue}
          options={[
            {
              value: 'calendar',
              title: 'Calendar month',
              description:
                '1st to the last day. Best if your income isn’t fixed.',
            },
            {
              value: 'set-day',
              title: 'Starts on a set day',
              description: 'For a fixed payday, e.g. the 25th to the 24th.',
            },
          ]}
        />
      </div>
    )
  },
}
