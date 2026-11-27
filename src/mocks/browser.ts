import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'
import { realtimeHandler } from './socket'

export const worker = setupWorker(...handlers, realtimeHandler as any)

export async function startMocks() {
  if (import.meta.env.VITE_ENABLE_MSW !== 'true') return
  await worker.start({ onUnhandledRequest: 'bypass', serviceWorker: { url: '/mockServiceWorker.js' } })
}
