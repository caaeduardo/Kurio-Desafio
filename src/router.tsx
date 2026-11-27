import { createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import App from './App'

function NotFound() {
  return <main className="empty-state route-not-found"><h1>404</h1><h2>Página não encontrada</h2><p>Essa rota não existe no marketplace.</p><a className="cta" href="/">Voltar ao início</a></main>
}

const rootRoute = createRootRoute({ component: App, notFoundComponent: NotFound })
const paths = ['/', '/market', '/detail', '/cart', '/payment', '/confirmation', '/login', '/signup', '/profile', '/wallets'] as const
const childRoutes = paths.map((path) => createRoute({ getParentRoute: () => rootRoute, path, component: () => null }))
const routeTree = rootRoute.addChildren(childRoutes)

export const router = createRouter({ routeTree })
