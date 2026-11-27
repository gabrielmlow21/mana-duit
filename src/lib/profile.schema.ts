import { z } from 'zod'
import { MAX_SEN } from './money'

export const cycleSettingsInput = z.object({
  cycleStartDay: z.number().int().min(1).max(31),
  cycleAmountSen: z.number().int().positive().max(MAX_SEN).nullable(),
})

export type CycleSettingsInput = z.input<typeof cycleSettingsInput>
