import { ws } from 'msw'
import { toSocketIo } from '@mswjs/socket.io-binding'
import { nftFixtures } from './data'
import { getMockScenario } from './scenario'
import { orders } from './data'

export const realtimeHandler = ws.link('ws://localhost:5173/socket.io')
realtimeHandler.addEventListener('connection', (connection) => {
  const { client, server } = toSocketIo(connection)
  client.on('subscribe', async (event) => {
    if (getMockScenario() === 'offline') return
    if (getMockScenario() === 'slow') await new Promise(resolve => setTimeout(resolve, 700))
    const nft = nftFixtures.find(item => item.id === '042')!
    nft.price = '1.24'
    nft.availability = 49
    nft.version = 2
    const sessionId = (event as any)?.sessionId ?? ''
    server.emit('nft.updated', { id: nft.id, price: nft.price, availability: nft.availability, version: nft.version, eventId: (event as any)?.eventId ?? 'fixture-1', sessionId })
    const latest = [...orders.entries()].reverse().find(([, record]) => record.userId === sessionId)
    if (latest) server.emit('order.updated', { id: latest[1].order.id, status: latest[1].order.status, version: latest[1].order.version ?? 1, eventId: `order-${latest[1].order.id}-v${latest[1].order.version ?? 1}`, idempotencyKey: latest[0], total: latest[1].order.total, transactionId: latest[1].order.transactionId, sessionId })
  })
})
