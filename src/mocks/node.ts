import { setupServer } from 'msw/node'
import { handlers } from './handlers'
import { realtimeHandler } from './socket'

export const server = setupServer(...handlers, realtimeHandler as any)
