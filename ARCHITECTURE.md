# Arquitetura Kurio

## Rede simulada

O cliente usa Axios em `/api`. Os handlers MSW mantêm fixtures de NFTs, carrinho, sessão, cotação e pedidos. O worker é iniciado por `VITE_ENABLE_MSW=true`, inclusive no build de demonstração; a publicação usa o rewrite SPA de `vercel.json`. O reset restaura cenários, sessão simulada e catálogo.

## Cenários MSW

`VITE_MSW_SCENARIO` define o cenário inicial. No navegador, ele pode ser trocado em `localStorage` pela chave `kurio-mock-scenario`; também existem `POST /api/mock/scenario` e `POST /api/mock/reset` para roteiros automatizados. Os cenários disponíveis são `success`, `empty`, `slow`, `out-of-order`, `offline`, `server-error`, `expired-session`, `coupon-expired`, `price-changed`, `sold-out`, `order-timeout` e `payment-declined`. O reset limpa sessões simuladas, favoritos, carrinhos, perfis, carteiras, pedidos e restaura catálogo, preços e versões.

O handler de borda aplica latência determinística, indisponibilidade de rede e `503`; os handlers de negócio exercitam `401`, `404`, `409`, `422`, `402` e timeout após persistir o pedido. No timeout, o reenvio com a mesma chave de idempotência recupera o snapshot criado, sem duplicação.

## Checkout e precisão

Preços trafegam como strings decimais. `decimal.js` calcula subtotal e taxa sem conversão para `number`. Ao abrir o pagamento, o cliente cria uma UUID v4 e a mantém no `sessionStorage` até a confirmação. O handler mantém `Map<idempotencyKey, { userId, payloadHash, order }>` e devolve o pedido original para reenvio idêntico da mesma sessão, `409` para conteúdo diferente e `403` para outra sessão.

## Tempo real

`socket.io-client` é conectado ao caminho `/socket.io`. O transporte é interceptado por `ws.link` do MSW e adaptado por `@mswjs/socket.io-binding`. O evento `subscribe` recebe um evento `nft.updated` versionado, exercitando o mesmo cliente Socket.IO usado pela aplicação.

O evento atualiza a mesma fixture usada pelo REST, portanto o próximo `GET /api/nfts` reflete preço, disponibilidade e versão publicados pelo socket. A limitação é que o transporte é local e só simula WebSocket no ambiente de demonstração; não representa consenso, autenticação real de carteira ou uma conexão blockchain.

`nft.updated` carrega `id`, `eventId`, `sessionId`, `version`, preço e disponibilidade. O cliente ignora versões antigas ou duplicadas e invalida as queries do catálogo; a revisão da tela de carrinho também é re-renderizada. `order.updated` carrega pedido, estado terminal, versão, chave de idempotência e sessão. Após `connect`, o cliente faz uma reconciliação REST e reenvia a subscription; no checkout, uma confirmação recebida após interrupção recupera o recibo pelo identificador do pedido.

## Sessão

O `QueryClient` é o limite do cache remoto. Logout chama a API, limpa o cache e remove o marcador local de sessão. Listeners de Socket.IO são removidos por `stopRealtime` ao encerrar a sessão.

## Integração e política de estado

As rotas são declaradas no TanStack Router, com os filtros do catálogo serializados em `search` para que cada combinação de busca, rede, faixa, ordenação e página tenha uma chave própria no TanStack Query. As chamadas REST passam pelo Axios e recebem o `AbortSignal` do Query; respostas obsoletas são descartadas pelo próprio ciclo da query. O catálogo usa `staleTime` de 30 segundos, uma tentativa de retry para falhas transitórias, `placeholderData` durante a troca de filtros e indicador de atualização em segundo plano. Erros, carregamento, vazio e sucesso possuem estados visuais separados.

Favoritos usam mutation otimista via REST/MSW e restauram o valor anterior se falharem. Carrinho, perfil e carteiras usam os endpoints Axios quando há sessão; o carrinho anônimo mantém apenas a seleção visual até o login. Mutations de checkout preservam os itens em erro e só limpam o carrinho após confirmação. O `QueryClient` é limpo no ciclo de sessão, isolando dados privados entre usuários.

## Interface e acessibilidade

O CSS mantém a composição desktop e adapta grids, formulários, checkout, carrinho, perfil e confirmação para tablet e mobile, com breakpoints para 390, 600, 768/900 e 1440px. Foi adicionado foco visível por teclado, `prefers-reduced-motion`, `overflow-x` protegido, imagens responsivas e shimmer reutilizável para estados de carregamento. A identidade usa os assets locais em `public/assets`; não houve substituição de imagens do layout. Ícones sem asset dedicado usam caracteres visuais com `aria-label` nos controles interativos.

## Contratos REST simulados

Todos os endpoints usam JSON e passam pelo Axios com base `/api`. Endpoints privados recebem `X-Session-Id`; pedidos também recebem `Idempotency-Key`.

| Recurso | Operações | Resposta principal |
| --- | --- | --- |
| Sessão/conta | `POST /login`, `POST /signup`, `GET /session`, `POST /logout` | usuário ou sessão; cadastro repetido retorna `409` |
| NFTs | `GET /nfts`, `GET /nfts/:id` | listagem com `search`, `collection`, `network`, `min`, `max`, `sort`, `page`, `limit`; detalhe retorna `404` |
| Favoritos | `GET /favorites`, `POST /favorites`, `DELETE /favorites/:id` | lista de IDs do usuário |
| Carrinho | `GET /cart`, `POST /cart`, `PATCH /cart/:id`, `DELETE /cart/:id` | itens com quantidade, preço e versão |
| Cotação | `POST /quote` | subtotal, desconto, taxa, total e disponibilidade; cupom inválido retorna `422` |
| Pedidos | `POST /orders`, `GET /orders/:id`, `GET /orders/:id/receipt` | pedido confirmado com snapshot, transação e total |
| Perfil | `GET/PUT /profile`, `POST /profile/password` | dados atualizados sem armazenar senha em claro |
| Carteiras | `GET /wallets`, `POST /wallets`, `PUT /wallets/:id` | carteiras do usuário |

Os handlers representam `401` para sessão inválida/expirada, `403` para autorização insuficiente quando aplicável, `404` para recurso inexistente, `409` para conflito de disponibilidade, preço/versão ou cadastro duplicado, `422` para validação/cupom e `400` para chave de idempotência ausente. O `POST /orders` guarda `payloadHash` por chave: reenvio idêntico recupera exatamente o mesmo pedido, enquanto a mesma chave com outro conteúdo retorna `409`.

## Limitações e decisões de entrega

Os cenários são determinísticos e locais. O Socket.IO é transportado pelo `ws.link` do MSW e não representa blockchain, autenticação real de carteira ou liquidação real. As medições Lighthouse e suas metas estão registradas em `audit/REPORT.md`; nenhum asset foi simplificado exclusivamente para melhorar a pontuação. O deploy público exige uma conta/projeto do provedor escolhido, mas o checkout limpo contém todas as configurações necessárias.
