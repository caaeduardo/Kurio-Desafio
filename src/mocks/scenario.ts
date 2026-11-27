export type MockScenario = 'success' | 'empty' | 'slow' | 'out-of-order' | 'offline' | 'server-error' | 'expired-session' | 'coupon-expired' | 'price-changed' | 'sold-out' | 'order-timeout' | 'payment-declined'

const key = 'kurio-mock-scenario'
let requestCount = 0
let timeoutKeys = new Set<string>()
let runtimeScenario: MockScenario | null = null

export function getMockScenario(): MockScenario {
  if (runtimeScenario) return runtimeScenario
  if (typeof window !== 'undefined') return (localStorage.getItem(key) || import.meta.env.VITE_MSW_SCENARIO || 'success') as MockScenario
  return (import.meta.env.VITE_MSW_SCENARIO || 'success') as MockScenario
}

export function setMockScenario(scenario: MockScenario) {
  runtimeScenario = scenario
  if (typeof window !== 'undefined') localStorage.setItem(key, scenario)
  return scenario
}

export function resetScenarioState() {
  requestCount = 0
  timeoutKeys = new Set()
  runtimeScenario = null
  if (typeof window !== 'undefined') localStorage.removeItem(key)
}

export async function simulateNetwork(url: string) {
  const scenario = getMockScenario()
  requestCount += 1
  if (scenario === 'offline') return 'offline' as const
  if (scenario === 'server-error' && url.includes('/api/nfts')) return 'server-error' as const
  const base = scenario === 'slow' ? 900 : scenario === 'out-of-order' ? (requestCount % 2 ? 650 : 80) : 0
  if (base) await new Promise(resolve => setTimeout(resolve, base))
  return 'ok' as const
}

export function shouldReturnEmpty(url: string) { return getMockScenario() === 'empty' && url.includes('/api/nfts') }
export function shouldDeclinePayment() { return getMockScenario() === 'payment-declined' }
export function shouldChangePrice() { return getMockScenario() === 'price-changed' }
export function shouldSellOut() { return getMockScenario() === 'sold-out' }
export function shouldExpireSession() { return getMockScenario() === 'expired-session' }
export function shouldExpireCoupon() { return getMockScenario() === 'coupon-expired' }
export function shouldTimeoutOrder(keyValue: string) { if (getMockScenario() !== 'order-timeout' || timeoutKeys.has(keyValue)) return false; timeoutKeys.add(keyValue); return true }
