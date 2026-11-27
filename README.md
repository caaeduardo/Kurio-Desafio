# Kurio NFT Marketplace

## Executar

```powershell
npm.cmd install
npm.cmd run dev
```

Abra `http://localhost:5173`.

O MSW fica ativo no desenvolvimento e no build de demonstração quando `VITE_ENABLE_MSW=true`. Copie `.env.example` para `.env.local` para ativá-lo localmente. A aplicação não depende de backend privado.

Variáveis: `VITE_ENABLE_MSW=true` e `VITE_MSW_SCENARIO=success`.

Credenciais fictícias: qualquer e-mail e senha não vazios funcionam; `segundo@kurio.test` seleciona o segundo usuário, `expirado@kurio.test` simula sessão expirada e `existente@kurio.test` simula conflito de cadastro.

Os cenários disponíveis são `success`, `empty`, `slow`, `out-of-order`, `offline`, `server-error`, `expired-session`, `coupon-expired`, `price-changed`, `sold-out`, `order-timeout` e `payment-declined`. Altere com `POST /api/mock/scenario` ou pela chave `kurio-mock-scenario` no `localStorage`; restaure com `POST /api/mock/reset`.

## Verificações

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run build
```

O checkout usa a chave `Idempotency-Key`, preserva a mesma chave em reenvios e retorna `409 Conflict` se o payload for alterado. O worker de demonstração está em `public/mockServiceWorker.js`.

## Testes E2E

Instale o navegador uma vez e execute a suíte nos projetos Chromium desktop (1440px) e mobile (390px):

```powershell
npm.cmd exec playwright install chromium
npm.cmd run test:e2e
```

Os testes isolam `localStorage`, `sessionStorage` e o estado MSW via `POST /api/mock/reset`. Os cenários sensíveis usam `POST /api/mock/scenario`; latência, timeout e Socket.IO passam pelos mocks reais. O relatório HTML é gravado em `playwright-report/` e traces/vídeos de falhas em `test-results/`.

Os projetos executam Chromium em desktop 1440px e mobile 390px. Defina `PLAYWRIGHT_CHROME_PATH` para escolher outro Chrome instalado.

Para atualizar regressões visuais versionadas:

```powershell
npm.cmd run test:e2e:update
npm.cmd run test:e2e:report

```

## Auditoria Lighthouse

```powershell
npm.cmd run audit:lighthouse
```

São feitas três medições por página e perfil usando o cenário `success`. Os relatórios HTML/JSON ficam em `audit/results/`, a configuração em `audit/lighthouse-settings.json` e as medianas em `audit/REPORT.md`.

## Deploy

O projeto está preparado para Vercel. O `vercel.json` reescreve as rotas para `index.html`, permitindo refresh direto; configure `VITE_ENABLE_MSW=true` no provedor. O build é `npm.cmd run build` e a saída é `dist/`. A URL pública depende da conta/projeto de hospedagem escolhido.
