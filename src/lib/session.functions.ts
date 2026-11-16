import { createServerFn } from '@tanstack/react-start'
import { getSessionUser } from './auth.server'

export const fetchSessionUser = createServerFn({ method: 'GET' }).handler(() =>
  getSessionUser(),
)
