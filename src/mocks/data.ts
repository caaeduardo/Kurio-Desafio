import type { ApiNft, CartItem, Order } from '../lib/api'

export const nftFixtures: ApiNft[] = [
  { id: '042', name: 'Emerald Ape', price: '1.19', image: '/assets/ape.png', availability: 50, version: 1 },
  { id: '009', name: 'Sage Nomad', price: '1.69', image: '/assets/sage.png', availability: 30, version: 1 },
  { id: '552', name: 'Neon Vessel', price: '1.99', image: '/assets/ivory.png', availability: 12, version: 1 },
  { id: '118', name: 'Cosmic Bloom', price: '1.29', image: '/assets/violet.png', availability: 18, version: 1 },
  { id: '314', name: 'Violet Nomad', price: '1.39', image: '/assets/violet.png', availability: 24, version: 1 },
  { id: '088', name: 'Ivory Baron', price: '1.79', image: '/assets/ivory.png', availability: 15, version: 1 },
  { id: '207', name: 'Golden Beat', price: '0.99', image: '/assets/golden.png', availability: 20, version: 1 },
  { id: '071', name: 'Golden Frequency', price: '0.59', image: '/assets/golden.png', availability: 17, version: 1 },
  { id: '160', name: 'Golden Signal', price: '0.39', image: '/assets/golden.png', availability: 33, version: 1 },
]

export const cartFixture: CartItem[] = [
  { nftId: '042', quantity: 2, unitPrice: '1.19', version: 1 },
  { nftId: '314', quantity: 6, unitPrice: '1.39', version: 1 },
  { nftId: '088', quantity: 9, unitPrice: '1.79', version: 1 },
]

export const orders = new Map<string, { userId: string; payloadHash: string; order: Order }>()
