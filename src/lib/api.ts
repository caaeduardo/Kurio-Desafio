import axios from 'axios'

export type ApiNft = {
  id: string
  name: string
  price: string
  image: string
  availability: number
  version: number
}

export type NftListParams = { search?: string; collection?: string; network?: string; min?: number; max?: number; sort?: string; page?: number; limit?: number }
export type CartItem = { nftId: string; quantity: number; unitPrice: string; version: number }
export type OrderPayload = { items: CartItem[]; network: string; wallet: string; coupon?: string }
export type Order = OrderPayload & { id: string; status: 'pending' | 'confirmed' | 'declined'; total: string; transactionId: string; version?: number }
export type Quote = { subtotal: string; discount: string; fee: string; total: string; available: boolean }
export type Profile = { displayName: string; username: string; email: string; ens?: string; avatarUrl?: string }
export type Wallet = { id: string; name: string; network: string; address: string; ens?: string; type?: string }

export const apiClient = axios.create({ baseURL: '/api', timeout: 5000, headers: { 'Content-Type': 'application/json' } })
const sessionHeaders = () => { try { const id = JSON.parse(localStorage.getItem('kurio-session') ?? 'null')?.id; return id ? { 'X-Session-Id': id } : {} } catch { return {} } }

export const api = {
  listNfts: (params?: NftListParams, signal?: AbortSignal) => apiClient.get<{ items: ApiNft[] }>('/nfts', { params, signal }).then(({ data }) => data.items),
  getNft: (id: string, signal?: AbortSignal) => apiClient.get<ApiNft>(`/nfts/${id}`, { signal }).then(({ data }) => data),
  getFavorites: () => apiClient.get<{ ids: string[] }>('/favorites', { headers: sessionHeaders() }).then(({ data }) => data.ids),
  addFavorite: (id: string) => apiClient.post<{ ids: string[] }>('/favorites', { nftId: id }, { headers: sessionHeaders() }).then(({ data }) => data.ids),
  removeFavorite: (id: string) => apiClient.delete<{ ids: string[] }>(`/favorites/${id}`, { headers: sessionHeaders() }).then(({ data }) => data.ids),
  getCart: () => apiClient.get<{ items: CartItem[] }>('/cart', { headers: sessionHeaders() }).then(({ data }) => data.items),
  addCartItem: (item: CartItem) => apiClient.post<{ items: CartItem[] }>('/cart', item, { headers: sessionHeaders() }).then(({ data }) => data.items),
  updateCartItem: (id: string, quantity: number) => apiClient.patch<{ items: CartItem[] }>(`/cart/${id}`, { quantity }, { headers: sessionHeaders() }).then(({ data }) => data.items),
  removeCartItem: (id: string) => apiClient.delete<{ items: CartItem[] }>(`/cart/${id}`, { headers: sessionHeaders() }).then(({ data }) => data.items),
  applyCoupon: (code: string, items: CartItem[] = []) => apiClient.post<Quote>('/quote', { code, items }, { headers: sessionHeaders() }).then(({ data }) => data),
  createOrder: (payload: OrderPayload, idempotencyKey: string) => apiClient.post<Order>('/orders', payload, { headers: { ...sessionHeaders(), 'Idempotency-Key': idempotencyKey } }).then(({ data }) => data),
  getOrder: (id: string, signal?: AbortSignal) => apiClient.get<Order>(`/orders/${id}`, { headers: sessionHeaders(), signal }).then(({ data }) => data),
  getReceipt: (id: string, signal?: AbortSignal) => apiClient.get<Order>(`/orders/${id}/receipt`, { headers: sessionHeaders(), signal }).then(({ data }) => data),
  getProfile: () => apiClient.get<Profile>('/profile', { headers: sessionHeaders() }).then(({ data }) => data),
  updateProfile: (payload: Profile) => apiClient.put<Profile>('/profile', payload, { headers: sessionHeaders() }).then(({ data }) => data),
  changePassword: (currentPassword: string, newPassword: string) => apiClient.post<{ ok: boolean }>('/profile/password', { currentPassword, newPassword }, { headers: sessionHeaders() }).then(({ data }) => data),
  getWallets: () => apiClient.get<Wallet[]>('/wallets', { headers: sessionHeaders() }).then(({ data }) => data),
  createWallet: (payload: Omit<Wallet, 'id'>) => apiClient.post<Wallet>('/wallets', payload, { headers: sessionHeaders() }).then(({ data }) => data),
  updateWallet: (id: string, payload: Partial<Omit<Wallet, 'id'>>) => apiClient.put<Wallet>(`/wallets/${id}`, payload, { headers: sessionHeaders() }).then(({ data }) => data),
  session: () => { let id=''; try { id=JSON.parse(localStorage.getItem('kurio-session')??'null')?.id??'' } catch { /* empty session */ } return apiClient.get<{ user: { id: string; name: string } | null }>('/session', { headers: { 'X-Session-Id': id } }).then(({ data }) => data) },
  login: (payload: { email: string; password: string }) => apiClient.post<{ user: { id: string; name: string } }>('/login', payload).then(({ data }) => data),
  signup: (payload: { username: string; email: string; password: string }) => apiClient.post<{ user: { id: string; name: string } }>('/signup', payload).then(({ data }) => data),
  logout: () => apiClient.post('/logout'),
}
