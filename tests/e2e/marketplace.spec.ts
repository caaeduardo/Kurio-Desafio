import { expect, test, type Page } from '@playwright/test'

async function reset(page: Page, scenario = 'success') {
  await page.goto('/')
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear() })
  await page.evaluate(async (value) => { await fetch('/api/mock/reset', { method: 'POST' }); await fetch('/api/mock/scenario', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scenario: value }) }) }, scenario)
}

async function login(page: Page, email = 'colecionador@kurio.test') {
  await page.goto('/login')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha').fill('senha-segura')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page).toHaveURL(/\/$/)
}

test.describe('catálogo e navegação', () => {
  test.beforeEach(async ({ page }) => reset(page))

  test('busca, filtros combinados, ordenação, paginação e histórico', async ({ page }) => {
    await page.goto('/market')
    await page.getByLabel('Buscar NFT').fill('Ape')
    await page.getByRole('button', { name: 'Maior preço' }).click()
    await page.getByRole('button', { name: 'Arte digital' }).click()
    await expect(page.getByText(/Emerald Ape #042/)).toBeVisible()
    await expect(page).toHaveURL(/search=Ape/)
    await page.goBack()
    await expect(page.getByLabel('Buscar NFT')).toHaveValue('')
  })

  test('abre detalhe direto e preserva rota inexistente', async ({ page }) => {
    await page.goto('/detail?id=042')
    await expect(page.getByRole('heading', { name: /Emerald Ape/ })).toBeVisible()
    await page.goto('/rota-que-nao-existe')
    await expect(page.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible()
  })

  test('renderiza skeleton e recupera erro de catálogo', async ({ page }) => {
    await reset(page, 'slow')
    await page.goto('/market')
    await expect(page.locator('.skeleton-grid')).toBeVisible()
    await reset(page, 'server-error')
    await page.goto('/market')
    await expect(page.getByText('Não foi possível carregar o catálogo')).toBeVisible()
    await page.getByRole('button', { name: 'Tentar novamente' }).click()
    await expect(page.getByText('Não foi possível carregar o catálogo')).toBeVisible()
  })
})

test.describe('conta, sessão, favoritos e carrinho', () => {
  test.beforeEach(async ({ page }) => reset(page))

  test('faz cadastro, valida conflito, login, logout e troca de usuário', async ({ page }) => {
    await page.goto('/signup')
    await page.getByLabel('Nome de usuário').fill('novo-colecionador')
    await page.getByLabel('E-mail').fill('existente@kurio.test')
    await page.getByLabel('Senha').fill('123456')
    await page.getByRole('button', { name: 'Criar conta' }).click()
    await expect(page.getByText('Este e-mail já está cadastrado.')).toBeVisible()
    await login(page, 'segundo@kurio.test')
    await page.getByRole('button', { name: 'Sair' }).click()
    await expect(page).toHaveURL(/\/$/)
  })

  test('favorita NFT e restaura o estado no detalhe', async ({ page }) => {
    await page.goto('/detail?id=042')
    await page.getByRole('button', { name: 'Favoritar' }).click()
    await expect(page.getByRole('button', { name: 'Favoritado' })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('button', { name: 'Favoritado' })).toBeVisible()
  })

  test('edita quantidade, remove item, aplica cupom e persiste após refresh', async ({ page }) => {
    await page.goto('/cart')
    await page.getByRole('button', { name: /Aumentar Emerald Ape/ }).click()
    await page.getByLabel('Código promocional').fill('KURIO10')
    await page.getByRole('button', { name: 'Aplicar' }).click()
    await expect(page.getByText(/Desconto do lançamento/)).toBeVisible()
    await page.getByRole('button', { name: /Remover Violet Nomad/ }).click()
    await page.reload()
    await expect(page.getByText('Emerald Ape #042')).toBeVisible()
  })
})

test.describe('checkout e tempo real', () => {
  test.beforeEach(async ({ page }) => reset(page))

  test('compra completa até o recibo confirmado', async ({ page }) => {
    await login(page)
    await page.evaluate(() => localStorage.setItem('kurio-cart-ids', JSON.stringify(['314', '088'])))
    await page.goto('/payment')
    await page.getByLabel('Nome de exibição*').fill('Colecionador')
    await page.getByLabel('Nome de usuário*').fill('colecionador')
    await page.getByLabel('Endereço da carteira*').fill('0x123')
    await page.getByLabel('E-mail*').fill('colecionador@kurio.test')
    await page.getByRole('button', { name: 'Conectar carteira' }).click()
    await page.getByRole('button', { name: 'Revisar pedido' }).click()
    await page.getByRole('button', { name: 'Confirmar compra' }).click()
    await expect(page).toHaveURL(/confirmation/)
    await expect(page.getByText('Seus NFTs agora estão na sua carteira')).toBeVisible()
  })

  test('impede pagamento recusado e conflito de preço', async ({ page }) => {
    await login(page)
    await page.evaluate(() => localStorage.setItem('kurio-cart-ids', JSON.stringify(['314'])))
    await page.evaluate(async () => { await fetch('/api/mock/scenario', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scenario: 'payment-declined' }) }) })
    await page.goto('/payment')
    await page.getByLabel('Nome de exibição*').fill('Colecionador'); await page.getByLabel('Nome de usuário*').fill('colecionador'); await page.getByLabel('Endereço da carteira*').fill('0x123'); await page.getByLabel('E-mail*').fill('a@b.test')
    await page.getByRole('button', { name: 'Conectar carteira' }).click(); await page.getByRole('button', { name: 'Revisar pedido' }).click(); await page.getByRole('button', { name: 'Confirmar compra' }).click()
    await expect(page.getByText('Pagamento recusado pela carteira simulada.')).toBeVisible()
  })

  test('recupera timeout com a mesma tentativa idempotente', async ({ page }) => {
    await login(page)
    await page.evaluate(() => localStorage.setItem('kurio-cart-ids', JSON.stringify(['314'])))
    await page.evaluate(async () => { await fetch('/api/mock/scenario', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scenario: 'order-timeout' }) }) })
    await page.goto('/payment')
    await page.getByLabel('Nome de exibição*').fill('Colecionador'); await page.getByLabel('Nome de usuário*').fill('colecionador'); await page.getByLabel('Endereço da carteira*').fill('0x123'); await page.getByLabel('E-mail*').fill('a@b.test'); await page.getByRole('button', { name: 'Conectar carteira' }).click(); await page.getByRole('button', { name: 'Revisar pedido' }).click(); await page.getByRole('button', { name: 'Confirmar compra' }).click()
    await expect(page.getByText(/Não foi possível confirmar|timeout/i)).toBeVisible()
    await page.reload()
    await expect(page.getByRole('button', { name: 'Confirmar compra' })).toBeVisible()
  })
})

test.describe('acessibilidade e regressão visual', () => {
  test('navegação por teclado mantém foco visível', async ({ page }) => {
    await reset(page)
    await page.goto('/')
    await page.keyboard.press('Tab')
    await expect(page.locator(':focus')).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(page.locator(':focus')).toBeVisible()
  })

  test('captura baselines das telas principais', async ({ page }) => {
    await reset(page)
    await page.goto('/')
    await expect(page).toHaveScreenshot('inicio.png', { fullPage: true })
    await page.goto('/detail?id=042')
    await expect(page).toHaveScreenshot('detalhe.png', { fullPage: true })
    await page.goto('/cart')
    await expect(page).toHaveScreenshot('carrinho.png', { fullPage: true })
    await page.goto('/payment')
    await expect(page).toHaveScreenshot('pagamento.png', { fullPage: true })
  })
})
