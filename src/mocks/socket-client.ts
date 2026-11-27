import { io, type Socket } from 'socket.io-client'

export const realtimeSocket: Socket = io(window.location.origin, {
  path: '/socket.io',
  autoConnect: false,
  transports: ['websocket'],
})

export type NftUpdatedEvent = { id: string; price: string; availability: number; version: number; eventId: string; sessionId?: string }
export type OrderUpdatedEvent = { id: string; status: 'pending' | 'confirmed' | 'declined'; version: number; eventId: string; sessionId?: string; idempotencyKey?: string; total?: string; transactionId?: string }

const currentSessionId = () => { try { return JSON.parse(localStorage.getItem('kurio-session') ?? 'null')?.id ?? '' } catch { return '' } }

export function startRealtime(onNftUpdated: (event: NftUpdatedEvent) => void, onOrderUpdated: (event: OrderUpdatedEvent) => void, onReconnect: () => void) {
  realtimeSocket.on('nft.updated', onNftUpdated)
  realtimeSocket.on('order.updated', onOrderUpdated)
  realtimeSocket.on('connect', () => { realtimeSocket.emit('subscribe', { eventId: crypto.randomUUID(), sessionId: currentSessionId() }); onReconnect() })
  realtimeSocket.connect()
}

export function stopRealtime() {
  realtimeSocket.removeAllListeners()
  realtimeSocket.disconnect()
}
