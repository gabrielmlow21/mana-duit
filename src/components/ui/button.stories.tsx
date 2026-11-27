import type { Meta, StoryObj } from '@storybook/react-vite'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from './button'

const meta = {
  title: 'UI/Button',
  component: Button,
  args: { children: 'Save' },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Variants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button>Save</Button>
      <Button variant="outline">Sign out</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="ghost">Cancel</Button>
      <Button variant="ghost-destructive">
        <Trash2 />
        Delete
      </Button>
      <Button variant="destructive">Tap again to delete</Button>
      <Button size="sm">
        <Plus />
        Add
      </Button>
      <Button size="save">Save</Button>
      <Button disabled>Saving…</Button>
    </div>
  ),
}
