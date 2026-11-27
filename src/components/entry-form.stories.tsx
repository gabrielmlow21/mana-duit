import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { emptyEntryValues } from '#/lib/entry-form'
import { categories } from '#/stories/fixtures'
import { Button } from './ui/button'
import { EntryForm } from './entry-form'

const meta = {
  title: 'Add/Entry form',
  component: EntryForm,
  args: {
    label: 'Add',
    categories,
    defaultValues: emptyEntryValues(),
    repeatMode: { type: 'optional' },
    onSubmit: fn(),
    footer: (
      <Button type="submit" size="save" className="w-full sm:w-auto">
        Save
      </Button>
    ),
  },
} satisfies Meta<typeof EntryForm>

export default meta
type Story = StoryObj<typeof meta>

export const Spent: Story = {}

export const SpentRepeating: Story = {
  args: {
    defaultValues: {
      ...emptyEntryValues(),
      amount: '129.00',
      categoryId: 'bills',
      note: 'Unifi',
      repeat: true,
    },
  },
}

export const CustomRepeat: Story = {
  args: {
    defaultValues: {
      ...emptyEntryValues(),
      amount: '80.00',
      categoryId: 'other',
      note: 'Cleaner',
      repeat: true,
      frequency: 'custom',
      customEvery: '2',
      customUnit: 'week',
    },
  },
}

export const Salary: Story = {
  args: {
    lastSalarySen: 500_000,
    defaultValues: {
      ...emptyEntryValues(),
      direction: 'received',
      from: 'salary',
      repeat: true,
    },
  },
}

export const Refund: Story = {
  args: {
    defaultValues: {
      ...emptyEntryValues(),
      direction: 'received',
      from: 'refund',
      amount: '30.00',
      categoryId: 'shopping',
      note: 'Refund for the shoes',
      when: '2026-11-08T16:40',
    },
  },
}

export const ServerError: Story = {
  args: {
    defaultValues: {
      ...emptyEntryValues(),
      amount: '12.50',
      categoryId: 'food',
    },
    error: 'Couldn’t save: Network error. Your entry is still here, try again.',
  },
}
